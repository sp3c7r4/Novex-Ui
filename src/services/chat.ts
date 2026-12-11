import { api } from "@/lib/api-client";
import { readSse } from "@/lib/sse";
import type {
  ChatMessage,
  ChatThread,
  Citation,
  Feedback,
  MessageSteps,
  SendMessageInput,
  SourceRef,
} from "@/types";

/* @info - Chats live on the server (backend/src/modules/chat). Each chat is
   private to the person who started it. Answers stream as server-sent events:
   step -> citations -> token... -> done, or error. */

const base = (workspaceId: string) => `/workspaces/${workspaceId}/chats`;

export interface MessagePage {
  messages: ChatMessage[];
  /** pass back as `before` to read the page above these, null when done */
  nextCursor: string | null;
}

export interface ThreadPage {
  threads: ChatThread[];
  nextCursor: string | null;
}

/* Newest page first; the server decides the size. */
export async function listThreads(
  workspaceId: string,
  _viewerId: string,
  before?: string | null,
): Promise<ThreadPage> {
  const query = before ? `?before=${encodeURIComponent(before)}` : "";
  return api.get<ThreadPage>(`${base(workspaceId)}${query}`);
}

export async function createThread(
  workspaceId: string,
  _viewerId: string,
): Promise<ChatThread> {
  return (await api.post<{ thread: ChatThread }>(base(workspaceId))).thread;
}

export async function renameThread(
  workspaceId: string,
  threadId: string,
  title: string,
): Promise<void> {
  await api.patch(`${base(workspaceId)}/${threadId}`, {
    title: title.trim().slice(0, 80),
  });
}

/* The server removes its messages, feedback and share link with it. */
export async function deleteThread(
  workspaceId: string,
  threadId: string,
): Promise<void> {
  await api.delete(`${base(workspaceId)}/${threadId}`);
}

/* shortcut: chat-only attachments are not uploaded yet; only their names
   travel with the question. Add POST /workspaces/:id/attachments (R2, never
   added to the knowledge base) when the answer should read them. */
export async function uploadAttachment(
  input: { name: string; size: number },
  onProgress: (percent: number) => void,
  _signal?: AbortSignal,
): Promise<void> {
  if (input.size > 25 * 1024 * 1024) {
    throw new Error("This file is larger than 25 MB.");
  }
  onProgress(100);
}

export async function listMessages(
  workspaceId: string,
  threadId: string,
  before?: string | null,
): Promise<MessagePage> {
  const query = before ? `?before=${encodeURIComponent(before)}` : "";
  return api.get<MessagePage>(
    `${base(workspaceId)}/${threadId}/messages${query}`,
  );
}

export async function recordFeedback(
  workspaceId: string,
  messageId: string,
  feedback: Feedback,
  comment?: string,
): Promise<void> {
  await api.post(`${base(workspaceId)}/messages/${messageId}/feedback`, {
    feedback,
    ...(comment && { comment }),
  });
}

/* Streams one answer. onChunk gets text as it arrives; onSteps gets the files
   searched once retrieval is done. Resolves with the saved answer. */
export async function streamAnswer(
  input: SendMessageInput,
  onChunk: (chunk: string) => void,
  signal?: AbortSignal,
  onSteps?: (steps: MessageSteps) => void,
): Promise<ChatMessage | undefined> {
  const res = await api.stream(
    `${base(input.workspaceId)}/${input.threadId}/messages`,
    {
      content: input.content,
      mode: input.mode,
      mentionFileId: input.mentionFileId ?? null,
      ...(input.attachments?.length && { attachments: input.attachments }),
    },
    signal,
  );

  for await (const { event, data } of readSse(res)) {
    if (event === "citations") {
      const found = data as {
        grounded: boolean;
        citations: Citation[];
        steps: MessageSteps;
        sources: SourceRef[];
      };
      if (found.grounded) onSteps?.(found.steps);
    } else if (event === "token") {
      onChunk((data as { text: string }).text);
    } else if (event === "done") {
      return (data as { message?: ChatMessage }).message;
    } else if (event === "error") {
      throw new Error((data as { message: string }).message);
    }
  }
  return undefined;
}
