"use client";

import { MessageSquare, SquarePen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ChatThread } from "@/types";

export function relativeTime(iso: string): string {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function ChatHistoryList({
  threads,
  loading,
  hasMore,
  onLoadMore,
  activeThreadId,
  onOpen,
  onNewChat,
}: {
  threads: ChatThread[];
  loading: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
  activeThreadId: string | null;
  onOpen: (threadId: string) => void;
  onNewChat: () => void;
}) {
  return (
    <>
      <div className="flex items-center justify-between px-4 pb-1 pt-4">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Chats
          <span className="ml-1.5 tabular-nums">{threads.length}</span>
        </span>
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onNewChat}
          aria-label="New chat"
          className="text-muted-foreground hover:text-foreground"
        >
          <SquarePen />
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-2">
        {loading ? (
          <div className="space-y-2 px-1.5 pt-1">
            {[0, 1, 2, 3].map((key) => (
              <Skeleton key={key} className="h-11 w-full rounded-lg" />
            ))}
          </div>
        ) : threads.length === 0 ? (
          <div className="px-3 py-10 text-center">
            <MessageSquare className="mx-auto size-8 text-muted-foreground/70" />
            <p className="mt-3 text-sm font-medium">No chats yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Ask your first question and it will show up here.
            </p>
          </div>
        ) : (
          <>
            <ul className="space-y-0.5">
              {threads.map((thread) => {
                const active = thread.id === activeThreadId;
                return (
                  <li key={thread.id}>
                    <button
                      type="button"
                      onClick={() => onOpen(thread.id)}
                      aria-current={active || undefined}
                      className={cn(
                        "flex w-full flex-col rounded-lg px-3 py-2 text-left transition-colors duration-150 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active && "bg-muted",
                      )}
                    >
                      <span className="truncate text-[13px]">
                        {thread.title}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {relativeTime(thread.updatedAt)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {hasMore && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onLoadMore}
                className="mt-1 w-full text-xs text-muted-foreground"
              >
                Load more chats
              </Button>
            )}
          </>
        )}
      </div>
    </>
  );
}
