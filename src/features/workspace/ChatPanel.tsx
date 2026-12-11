"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ChevronDown,
  History,
  Loader2,
  Lock,
  MoreHorizontal,
  PanelLeft,
  Share2,
  SquarePen,
  Users,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import type { useChat } from "@/hooks/useChat";
import { getShare } from "@/services/shares";
import type {
  ChatMessage,
  ChatMode,
  Feedback,
  ThreadShare,
  Workspace,
  WorkspaceFile,
} from "@/types";
import { ChatComposer } from "./ChatComposer";
import { ChatMessageItem } from "./ChatMessageItem";
import { SHARE_LABEL, ShareDialog } from "./ShareDialog";
import { ThreadSkeleton } from "./WorkspaceSkeleton";

const STARTERS = [
  "Explain the main idea in these files",
  "Quiz me on the first week",
  "Summarise the key definitions",
];

const DOCK_EASE = [0.22, 1, 0.36, 1] as const;

/* @info - Keeps a callback's identity fixed while it always calls the latest
   closure, so memoised messages are not re-rendered on every chunk. */
function useStable<A extends unknown[], R>(fn: (...args: A) => R) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  return useCallback((...args: A) => ref.current(...args), []);
}

export function ChatPanel({
  workspace,
  files,
  chat,
  composerValue,
  onComposerValueChange,
  mentionFileId,
  onMentionChange,
  onOpenFile,
  onOpenSidebar,
  viewerId,
}: {
  workspace: Workspace;
  files: WorkspaceFile[];
  chat: ReturnType<typeof useChat>;
  composerValue: string;
  onComposerValueChange: (value: string) => void;
  mentionFileId: string | null;
  onMentionChange: (fileId: string | null) => void;
  onOpenFile: (fileId: string) => void;
  onOpenSidebar: () => void;
  viewerId: string;
}) {
  const {
    threads,
    activeThread,
    activeThreadId,
    messages,
    threadLoading,
    streaming,
    streamedText,
    streamSteps,
    error,
    messagesCursor,
    loadingOlder,
    loadOlder,
    send,
    stop,
    newChat,
    openThread,
    giveFeedback,
    rename,
    remove,
  } = chat;

  const reduceMotion = useReducedMotion();
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const [showJump, setShowJump] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [share, setShare] = useState<ThreadShare | null>(null);
  const isAdmin = workspace.role === "admin";
  const access = share?.access ?? "private";

  /* @info - The badge shows the open chat's link access, so load it per thread. */
  useEffect(() => {
    setShare(null);
    /* Only admins can share, so only they ask; members see "Private". */
    if (!activeThreadId || !isAdmin) return;
    let live = true;
    getShare(workspace.workspaceId, activeThreadId).then(
      (found) => live && setShare(found),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [activeThreadId, isAdmin, workspace.workspaceId]);

  /* @info - Docked means "a conversation exists". Loading counts as not docked so
     the composer does not slide on first paint. */
  const docked = messages.length > 0 || streaming || threadLoading;

  const streamingMessage = useMemo<ChatMessage | null>(
    () =>
      streaming
        ? {
            workspaceId: workspace.workspaceId,
            id: "streaming",
            threadId: activeThreadId ?? "",
            role: "assistant",
            content: streamedText,
            citations: [],
            grounded: true,
            createdAt: "",
            status: "streaming",
            steps: streamSteps ?? { viewed: [] },
          }
        : null,
    [
      streaming,
      streamedText,
      streamSteps,
      activeThreadId,
      workspace.workspaceId,
    ],
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: a different thread starts pinned to the bottom
  useEffect(() => {
    stickRef.current = true;
  }, [activeThreadId]);

  // Follow new content only while the reader has not scrolled away.
  // biome-ignore lint/correctness/useExhaustiveDependencies: run on every content change
  useLayoutEffect(() => {
    const node = scrollRef.current;
    if (node && stickRef.current) node.scrollTop = node.scrollHeight;
  }, [messages, streamedText, streamSteps, docked]);

  const onScroll = () => {
    const node = scrollRef.current;
    if (!node) return;
    const gap = node.scrollHeight - node.scrollTop - node.clientHeight;
    stickRef.current = gap < 80;
    setShowJump(gap > 240);
  };

  const jumpToBottom = () => {
    const node = scrollRef.current;
    if (!node) return;
    stickRef.current = true;
    node.scrollTo({
      top: node.scrollHeight,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  const handleSend = useStable(
    (
      text: string,
      mode: ChatMode = "explain",
      fileId: string | null = null,
      attachments: { name: string }[] = [],
    ) => {
      const scopeTitle = files.find((file) => file.id === fileId)?.name;
      onComposerValueChange("");
      onMentionChange(null);
      stickRef.current = true;
      void send(text, mode, fileId, scopeTitle, attachments);
    },
  );

  const mentorHelp = useStable(() =>
    handleSend(
      "Help me write a question for my mentor about this topic",
      "mentor",
    ),
  );

  const regenerate = useStable((messageId: string) => {
    const index = messages.findIndex((message) => message.id === messageId);
    const prompt = messages
      .slice(0, index)
      .reverse()
      .find((message) => message.role === "user");
    if (prompt) {
      handleSend(
        prompt.content,
        prompt.mode ?? "explain",
        prompt.scope?.fileId ?? null,
        prompt.attachments ?? [],
      );
    }
  });

  const feedback = useStable(
    (id: string, value: Feedback, comment?: string) => {
      void giveFeedback(id, value, comment);
    },
  );

  const openSource = useStable((fileId: string) => onOpenFile(fileId));

  const copyConversation = async () => {
    const text = messages
      .map((m) => `${m.role === "user" ? "You" : "Novex"}: ${m.content}`)
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Conversation copied.");
    } catch {
      toast.error("Could not copy.");
    }
  };

  const dockTransition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.4, ease: DOCK_EASE };
  const fade = { duration: reduceMotion ? 0.12 : 0.2 };

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-background dark:bg-[color-mix(in_oklab,var(--card),white_3.5%)]">
      <header className="flex h-12 shrink-0 items-center gap-1.5 px-2 sm:px-4">
        <Button
          variant="ghost"
          size="icon-sm"
          className="lg:hidden"
          onClick={onOpenSidebar}
          aria-label="Open files"
        >
          <PanelLeft className="size-4" />
        </Button>

        {activeThread ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                aria-label="Chat actions"
                className="max-w-[50vw] gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground sm:max-w-xs"
              >
                <span className="truncate">
                  {activeThread?.title ?? "New chat"}
                </span>
                <ChevronDown className="size-3.5 shrink-0" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              <DropdownMenuItem
                onSelect={() => {
                  setRenameValue(activeThread?.title ?? "");
                  setRenameOpen(true);
                }}
              >
                Rename
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => setDeleteOpen(true)}
                className="text-destructive focus:text-destructive"
              >
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <span className="px-2 text-sm font-medium text-muted-foreground">
            New chat
          </span>
        )}

        <Badge variant="outline" className="gap-1 text-muted-foreground">
          {access === "members" ? (
            <Users className="size-3.5" />
          ) : (
            <Lock className="size-3.5" />
          )}
          <span className="hidden md:inline">{SHARE_LABEL[access]}</span>
        </Badge>

        {threadLoading && (
          <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
        )}

        {/* @info - Where you are, not a link. */}
        <div className="hidden min-w-0 flex-1 items-center justify-center gap-1.5 px-2 text-sm md:flex">
          <span className="text-muted-foreground">workspace /</span>
          <span className="truncate font-medium">{workspace.name}</span>
        </div>

        <div className="ml-auto flex items-center gap-0.5 text-muted-foreground md:ml-0">
          <span
            className="mr-1 hidden items-center gap-1 text-xs tabular-nums sm:flex"
            title={`${workspace.memberCount} members`}
          >
            <Users className="size-3.5" />
            {workspace.memberCount}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={newChat}
            aria-label="New chat"
          >
            <SquarePen className="size-4" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Chat history"
                className="hidden sm:inline-flex"
              >
                <History className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel>Your chats</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {threads.length === 0 ? (
                <DropdownMenuItem disabled>No chats yet</DropdownMenuItem>
              ) : (
                threads.map((thread) => (
                  <DropdownMenuItem
                    key={thread.id}
                    onSelect={() => void openThread(thread.id)}
                    className="justify-between gap-2"
                  >
                    <span className="truncate">{thread.title}</span>
                    {thread.id === activeThreadId && (
                      <span className="size-1.5 shrink-0 rounded-full bg-glow" />
                    )}
                  </DropdownMenuItem>
                ))
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {isAdmin && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShareOpen(true)}
              className="hidden gap-1.5 text-xs sm:inline-flex"
              aria-label="Share chat"
            >
              <Share2 className="size-3.5" />
              <span className="hidden sm:inline">Share</span>
            </Button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="More chat options"
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="sm:hidden">
                  Chat history
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="w-56">
                  <DropdownMenuLabel>Your chats</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {threads.length === 0 ? (
                    <DropdownMenuItem disabled>No chats yet</DropdownMenuItem>
                  ) : (
                    threads.map((thread) => (
                      <DropdownMenuItem
                        key={thread.id}
                        onSelect={() => void openThread(thread.id)}
                        className="justify-between gap-2"
                      >
                        <span className="truncate">{thread.title}</span>
                        {thread.id === activeThreadId && (
                          <span className="size-1.5 shrink-0 rounded-full bg-glow" />
                        )}
                      </DropdownMenuItem>
                    ))
                  )}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              {isAdmin && (
                <DropdownMenuItem
                  className="sm:hidden"
                  onSelect={() => setShareOpen(true)}
                >
                  Share
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                disabled={messages.length === 0}
                onSelect={() => void copyConversation()}
              >
                Copy conversation
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {isAdmin && (
        <ShareDialog
          open={shareOpen}
          onOpenChange={setShareOpen}
          workspace={workspace}
          thread={activeThread}
          messages={messages}
          viewerId={viewerId}
          share={share}
          onShareChange={setShare}
        />
      )}

      <div
        className={`flex min-h-0 flex-1 flex-col ${docked ? "" : "justify-center"}`}
      >
        {docked && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={fade}
            className="relative min-h-0 flex-1"
          >
            {/* shortcut: every message stays mounted, memo keeps streaming cheap; add windowing past ~200 messages */}
            {threadLoading && messages.length === 0 ? (
              <ThreadSkeleton />
            ) : (
              <div
                ref={scrollRef}
                onScroll={onScroll}
                className="h-full overflow-y-auto overscroll-contain"
              >
                <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-6">
                  {messagesCursor && (
                    <div className="flex justify-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void loadOlder()}
                        disabled={loadingOlder}
                        className="text-xs text-muted-foreground"
                      >
                        {loadingOlder && (
                          <Loader2 className="size-3.5 animate-spin" />
                        )}
                        Load earlier messages
                      </Button>
                    </div>
                  )}
                  {messages.map((message) => (
                    <ChatMessageItem
                      key={message.id}
                      message={message}
                      onOpenFile={openSource}
                      onFeedback={feedback}
                      onRegenerate={regenerate}
                      onMentorHelp={mentorHelp}
                    />
                  ))}
                  {streamingMessage && (
                    <ChatMessageItem
                      key="streaming"
                      message={streamingMessage}
                      onOpenFile={openSource}
                      onFeedback={feedback}
                      onRegenerate={regenerate}
                      onMentorHelp={mentorHelp}
                    />
                  )}
                </div>
              </div>
            )}

            <AnimatePresence>
              {showJump && (
                <motion.button
                  type="button"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.15 }}
                  onClick={jumpToBottom}
                  aria-label="Scroll to bottom"
                  className="absolute bottom-3 left-1/2 flex size-9 -translate-x-1/2 items-center justify-center rounded-full bg-secondary text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ArrowDown className="size-4" />
                </motion.button>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        <div className="relative mx-auto w-full max-w-[760px] px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
          <AnimatePresence mode="popLayout">
            {!docked && (
              <motion.div
                key="greeting"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={fade}
                className="pb-6 text-center"
              >
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  Ask anything about {workspace.name}
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  Questions about your files are answered from them, with
                  sources.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {error && (
            <p className="px-2 pb-2 text-xs text-destructive" role="alert">
              {error}
            </p>
          )}

          <motion.div
            layout="position"
            transition={dockTransition}
            className="relative z-10"
          >
            <ChatComposer
              files={files}
              streaming={streaming}
              onSend={handleSend}
              onStop={stop}
              value={composerValue}
              onValueChange={onComposerValueChange}
              mentionFileId={mentionFileId}
              onMentionChange={onMentionChange}
            />
          </motion.div>

          <AnimatePresence mode="popLayout">
            {!docked && (
              <motion.div
                key="starters"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={fade}
                className="no-scrollbar flex gap-2 overflow-x-auto pt-4 [mask-image:linear-gradient(to_right,black_85%,transparent)] sm:flex-wrap sm:justify-center sm:overflow-visible sm:[mask-image:none]"
              >
                {STARTERS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => handleSend(starter)}
                    className="shrink-0 whitespace-nowrap rounded-full bg-secondary/70 px-3.5 py-1.5 text-[13px] text-muted-foreground transition-colors duration-150 hover:border-border hover:bg-card hover:text-foreground active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {starter}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-base">Rename chat</DialogTitle>
          </DialogHeader>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void rename(renameValue);
              setRenameOpen(false);
            }}
          >
            <Input
              id="rename-chat"
              name="rename-chat"
              autoFocus
              value={renameValue}
              maxLength={80}
              aria-label="Chat title"
              onChange={(event) => setRenameValue(event.target.value)}
            />
            <Button type="submit" disabled={!renameValue.trim()}>
              Save
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this chat?</AlertDialogTitle>
            <AlertDialogDescription>
              The conversation and its answers are removed. This cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void remove()}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
