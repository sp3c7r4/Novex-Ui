"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  createThread,
  deleteThread,
  listMessages,
  listThreads,
  recordFeedback,
  renameThread,
  streamAnswer,
} from "@/services/chat";
import type {
  ChatMessage,
  ChatMode,
  ChatThread,
  Feedback,
  MessageSteps,
} from "@/types";

export function useChat(workspaceId: string, viewerId: string) {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [threadLoading, setThreadLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [streamedText, setStreamedText] = useState("");
  const [streamSteps, setStreamSteps] = useState<MessageSteps | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  /* One page in memory at a time; the cursor is where the next older page
     starts. null means "no older page". */
  const [messagesCursor, setMessagesCursor] = useState<string | null>(null);
  const [threadsCursor, setThreadsCursor] = useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);

  const loadThreads = useCallback(async () => {
    try {
      const page = await listThreads(workspaceId, viewerId);
      setThreads(page.threads);
      setThreadsCursor(page.nextCursor);
    } catch {
      setThreads([]);
    }
  }, [workspaceId, viewerId]);

  /* Older chats, appended below the ones already listed. */
  const loadMoreThreads = useCallback(async () => {
    if (!threadsCursor) return;
    try {
      const page = await listThreads(workspaceId, viewerId, threadsCursor);
      setThreads((current) => [...current, ...page.threads]);
      setThreadsCursor(page.nextCursor);
    } catch {
      setThreadsCursor(null);
    }
  }, [workspaceId, viewerId, threadsCursor]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await loadThreads();
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [loadThreads]);

  const openThread = useCallback(
    async (threadId: string) => {
      setThreadLoading(true);
      try {
        const page = await listMessages(workspaceId, threadId);
        setMessages(page.messages);
        setMessagesCursor(page.nextCursor);
        setActiveThreadId(threadId);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not load this chat.",
        );
      } finally {
        setThreadLoading(false);
      }
    },
    [workspaceId],
  );

  const newChat = useCallback(() => {
    abortRef.current?.abort();
    setActiveThreadId(null);
    setMessages([]);
    setMessagesCursor(null);
    setStreamedText("");
    setStreamSteps(null);
    setStreaming(false);
  }, []);

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const send = useCallback(
    async (
      content: string,
      mode: ChatMode,
      mentionFileId?: string | null,
      scopeTitle?: string,
      attachments: { name: string }[] = [],
    ) => {
      const trimmed = content.trim();
      if (!trimmed || streaming) return;

      let threadId = activeThreadId;
      if (!threadId) {
        const thread = await createThread(workspaceId, viewerId);
        threadId = thread.id;
        setActiveThreadId(thread.id);
        /* Not awaited: the list refresh must not stand between the send and the
           message appearing. */
        void loadThreads();
      }

      const optimistic: ChatMessage = {
        workspaceId,
        id: `optimistic-${Date.now()}`,
        threadId,
        role: "user",
        content: trimmed,
        citations: [],
        grounded: true,
        createdAt: new Date().toISOString(),
        status: "done",
        mode,
        attachments: attachments.length ? attachments : undefined,
        scope:
          mentionFileId && scopeTitle
            ? { fileId: mentionFileId, title: scopeTitle }
            : undefined,
      };
      setMessages((current) => [...current, optimistic]);
      setError(null);
      setStreaming(true);
      setStreamedText("");
      setStreamSteps(null);

      const controller = new AbortController();
      abortRef.current = controller;
      let accumulated = "";

      try {
        await streamAnswer(
          {
            workspaceId,
            threadId,
            content: trimmed,
            mode,
            mentionFileId,
            attachments,
          },
          (chunk) => {
            accumulated += chunk;
            setStreamedText(accumulated);
          },
          controller.signal,
          setStreamSteps,
        );
      } catch (err) {
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          setError(err instanceof Error ? err.message : "The answer failed.");
        }
      } finally {
        abortRef.current = null;
        /* Fetch the saved list first, then change everything in one commit.
           Clearing the streamed bubble before the list arrives is what made a
           finished answer disappear for a frame and come back. */
        let saved: Awaited<ReturnType<typeof listMessages>> | null = null;
        try {
          saved = await listMessages(workspaceId, threadId);
        } catch {
          saved = null;
        }
        setStreaming(false);
        setStreamedText("");
        setStreamSteps(null);
        if (saved) {
          setMessages(saved.messages);
          setMessagesCursor(saved.nextCursor);
        }
        void loadThreads();
      }
    },
    [activeThreadId, workspaceId, viewerId, streaming, loadThreads],
  );

  const giveFeedback = useCallback(
    async (messageId: string, feedback: Feedback, comment?: string) => {
      setMessages((current) =>
        current.map((message) =>
          message.id === messageId
            ? { ...message, feedback, feedbackComment: comment }
            : message,
        ),
      );
      try {
        await recordFeedback(workspaceId, messageId, feedback, comment);
      } catch {
        toast.error("Could not save your feedback.");
      }
    },
    [workspaceId],
  );

  /* The page above the first message on screen, prepended so the reader keeps
     their place. */
  const loadOlder = useCallback(async () => {
    if (!activeThreadId || !messagesCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await listMessages(
        workspaceId,
        activeThreadId,
        messagesCursor,
      );
      setMessages((current) => [...page.messages, ...current]);
      setMessagesCursor(page.nextCursor);
    } catch {
      setMessagesCursor(null);
    } finally {
      setLoadingOlder(false);
    }
  }, [activeThreadId, workspaceId, messagesCursor, loadingOlder]);

  const rename = useCallback(
    async (title: string) => {
      if (!activeThreadId || !title.trim()) return;
      await renameThread(workspaceId, activeThreadId, title);
      await loadThreads();
    },
    [activeThreadId, workspaceId, loadThreads],
  );

  const remove = useCallback(async () => {
    if (!activeThreadId) return;
    await deleteThread(workspaceId, activeThreadId);
    newChat();
    await loadThreads();
  }, [activeThreadId, workspaceId, newChat, loadThreads]);

  const activeThread =
    threads.find((thread) => thread.id === activeThreadId) ?? null;

  return {
    threads,
    activeThread,
    activeThreadId,
    messages,
    loading,
    threadLoading,
    streaming,
    streamedText,
    streamSteps,
    error,
    messagesCursor,
    threadsCursor,
    loadingOlder,
    loadOlder,
    loadMoreThreads,
    send,
    stop,
    newChat,
    openThread,
    giveFeedback,
    rename,
    remove,
  };
}
