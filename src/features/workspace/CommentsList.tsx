"use client";

import {
  ArrowLeft,
  ArrowUp,
  Loader2,
  MessagesSquare,
  MoreHorizontal,
  Reply,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type MentionQuery,
  mentionQueryAt,
  splitMentions,
} from "@/lib/comment-mentions";
import {
  buildCommentTree,
  type CommentNode,
  findNode,
} from "@/lib/comment-tree";
import { initialsOf } from "@/lib/workspace-avatar";
import {
  addComment,
  deleteComment,
  listComments,
  MAX_COMMENT_LENGTH,
} from "@/services/comments";
import { listMembers } from "@/services/workspaces";
import type { WorkspaceComment } from "@/types";
import { relativeTime } from "./ChatHistoryList";

/* Levels shown before a branch moves to "Continue this thread"; deeper than
   this the sidebar is too narrow to read. */
const MAX_DEPTH = 4;

function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-secondary text-[10px] font-semibold"
    >
      {initialsOf(name)}
    </span>
  );
}

/* @info - Workspace comments laid out like Reddit's thread view: a header row
   (avatar, name, time), the body at full width under it, actions on the right,
   and replies indented behind a straight line at any depth. Tapping a header
   or a line collapses that comment and everything under it. Past MAX_DEPTH a
   branch opens on its own ("Continue this thread"). Bodies are user text and
   render as plain text only. */
export function CommentsList({
  workspaceId,
  viewerId,
  isAdmin,
}: {
  workspaceId: string;
  viewerId: string;
  isAdmin: boolean;
}) {
  const [comments, setComments] = useState<WorkspaceComment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<WorkspaceComment | null>(null);
  const [sending, setSending] = useState(false);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  /* The comment a "Continue this thread" view is rooted at. */
  const [focusId, setFocusId] = useState<string | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  /* @mentions: who can be tagged, the "@..." being typed, and who was picked. */
  const [people, setPeople] = useState<{ userId: string; name: string }[]>([]);
  const [mention, setMention] = useState<MentionQuery | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let cancelled = false;
    listMembers(workspaceId).then(
      (list) =>
        !cancelled &&
        setPeople(
          list
            .filter((m) => m.userId !== viewerId)
            .map((m) => ({ userId: m.userId, name: m.name })),
        ),
      /* Tagging is optional: without the list, comments still work. */
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [workspaceId, viewerId]);

  const options = mention
    ? people
        .filter((p) =>
          p.name.toLowerCase().includes(mention.query.trim().toLowerCase()),
        )
        .slice(0, 5)
    : [];

  const readMention = (el: HTMLTextAreaElement) => {
    setMention(mentionQueryAt(el.value, el.selectionStart));
    setMentionIndex(0);
  };

  const choose = (person: { userId: string; name: string }) => {
    const el = input.current;
    if (!el || !mention) return;
    const caret = el.selectionStart;
    const insert = `@${person.name} `;
    const next = draft.slice(0, mention.start) + insert + draft.slice(caret);
    setDraft(next);
    setPicked((set) => new Set(set).add(person.userId));
    setMention(null);
    const at = mention.start + insert.length;
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(at, at);
    });
  };

  useEffect(() => {
    let cancelled = false;
    setComments(null);
    setError(null);
    listComments(workspaceId, viewerId).then(
      (list) => !cancelled && setComments(list),
      (e: Error) => !cancelled && setError(e.message),
    );
    return () => {
      cancelled = true;
    };
  }, [workspaceId, viewerId]);

  const roots = useMemo(() => buildCommentTree(comments ?? []), [comments]);
  const focused = focusId ? findNode(roots, focusId) : undefined;
  const shown = focused ? [focused] : roots;

  const toggle = (id: string) =>
    setCollapsed((set) => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const send = async () => {
    if (!draft.trim() || sending) return;
    /* Clear at once so anything typed while this sends is kept; put the text
       back only if the send fails and the box is still empty. */
    const text = draft;
    const target = replyTo;
    const tagged = [...picked];
    setDraft("");
    setReplyTo(null);
    setMention(null);
    setPicked(new Set());
    setSending(true);
    try {
      const comment = await addComment({
        workspaceId,
        viewerId,
        body: text,
        replyTo: target?.id,
        mentions: tagged,
      });
      setComments((list) => [...(list ?? []), comment]);
      if (target) {
        setCollapsed((set) => {
          const next = new Set(set);
          next.delete(target.id);
          return next;
        });
      }
      input.current?.focus();
      requestAnimationFrame(() =>
        end.current?.scrollIntoView({ block: "end", behavior: "smooth" }),
      );
    } catch (e) {
      setDraft((current) => current || text);
      setReplyTo((current) => current ?? target);
      setPicked((set) => new Set([...set, ...tagged]));
      toast.error((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  const remove = async (comment: WorkspaceComment) => {
    try {
      await deleteComment({ workspaceId, commentId: comment.id, viewerId });
      setComments(await listComments(workspaceId, viewerId));
      if (replyTo?.id === comment.id) setReplyTo(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const startReply = (comment: WorkspaceComment) => {
    setReplyTo(comment);
    input.current?.focus();
  };

  /* A render helper, not a component, so React does not remount it each render. */
  const renderNode = (node: CommentNode, depth: number) => {
    const { comment, children } = node;
    const isCollapsed = collapsed.has(comment.id);
    const deleted = Boolean(comment.deletedAt);
    const canDelete = !deleted && (comment.authorId === viewerId || isAdmin);
    const name = deleted ? "Deleted" : comment.authorName;
    return (
      <div>
        <button
          type="button"
          onClick={() => toggle(comment.id)}
          aria-expanded={!isCollapsed}
          aria-label={`${isCollapsed ? "Expand" : "Collapse"} comment by ${name}`}
          className="flex w-full min-w-0 items-center gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Avatar name={deleted ? "?" : comment.authorName} />
          <span className="truncate text-[13px] font-medium">{name}</span>
          <span className="shrink-0 text-[11px] text-muted-foreground">
            · {relativeTime(comment.createdAt)}
          </span>
          {isCollapsed && node.replyCount > 0 && (
            <span className="shrink-0 rounded-full bg-foreground/10 px-1.5 text-[10px] tabular-nums text-muted-foreground">
              +{node.replyCount}
            </span>
          )}
        </button>

        {!isCollapsed && (
          <>
            {deleted ? (
              <p className="mt-1.5 text-[13px] text-muted-foreground italic">
                This comment was deleted.
              </p>
            ) : (
              <p className="mt-1.5 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-foreground/90">
                {splitMentions(comment.body, comment.mentions ?? []).map(
                  (part, i) =>
                    part.kind === "mention" ? (
                      <span
                        // biome-ignore lint/suspicious/noArrayIndexKey: parts never reorder
                        key={i}
                        className={`font-medium text-glow ${part.userId === viewerId ? "rounded bg-glow/15 px-0.5" : ""}`}
                      >
                        {part.text}
                      </span>
                    ) : (
                      part.text
                    ),
                )}
              </p>
            )}

            {!deleted && (
              <div className="mt-1 flex items-center justify-end gap-0.5 text-muted-foreground">
                {canDelete && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        aria-label={`More actions for comment by ${name}`}
                        className="rounded-md p-1 transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <MoreHorizontal className="size-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-40">
                      <DropdownMenuItem
                        variant="destructive"
                        onSelect={() => void remove(comment)}
                      >
                        <Trash2 className="size-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
                <button
                  type="button"
                  onClick={() => startReply(comment)}
                  className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[12px] font-medium transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Reply className="size-3.5" />
                  Reply
                </button>
              </div>
            )}

            {children.length > 0 && (
              <div className="relative mt-1 ml-2 pl-3">
                {/* The thread line: collapses this comment's branch when tapped. */}
                <button
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  onClick={() => toggle(comment.id)}
                  className="group/line absolute inset-y-0 -left-1.5 flex w-3 cursor-pointer justify-center"
                >
                  <span className="w-px bg-foreground/15 transition-colors group-hover/line:bg-foreground/45" />
                </button>
                {depth + 1 > MAX_DEPTH ? (
                  <button
                    type="button"
                    onClick={() => setFocusId(comment.id)}
                    className="rounded py-1 text-[12px] font-medium text-glow hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Continue this thread ({node.replyCount})
                  </button>
                ) : (
                  <ul className="space-y-3 pt-1">
                    {children.map((child) => (
                      <li key={child.comment.id}>
                        {renderNode(child, depth + 1)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="flex items-center px-4 pb-1 pt-4">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Comments
          <span className="ml-1.5 tabular-nums">
            {comments?.filter((c) => !c.deletedAt).length ?? ""}
          </span>
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-2 pt-2">
        {error ? (
          <p className="py-3 text-xs text-destructive">{error}</p>
        ) : comments === null ? (
          <div className="space-y-4 pt-1">
            {[0, 1, 2].map((key) => (
              <div key={key} className="flex gap-2.5">
                <Skeleton className="size-6 rounded-lg" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-3 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : roots.length === 0 ? (
          <div className="px-3 py-10 text-center">
            <MessagesSquare className="mx-auto size-8 text-muted-foreground/70" />
            <p className="mt-3 text-sm font-medium">No comments yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Leave a note for everyone in this workspace.
            </p>
          </div>
        ) : (
          <>
            {focusId && (
              <button
                type="button"
                onClick={() => setFocusId(null)}
                className="mb-3 flex items-center gap-1 rounded text-[12px] font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ArrowLeft className="size-3.5" />
                Back to all comments
              </button>
            )}
            <ul className="divide-y divide-foreground/[0.07]">
              {shown.map((node) => (
                <li key={node.comment.id} className="py-3 first:pt-0">
                  {renderNode(node, 0)}
                </li>
              ))}
            </ul>
          </>
        )}
        <div ref={end} />
      </div>

      {!error && (
        <div className="relative px-2.5 pt-1">
          {options.length > 0 && (
            <div
              id="comment-mentions"
              role="listbox"
              aria-label="People to tag"
              className="absolute inset-x-2.5 bottom-full z-20 mb-1.5 overflow-hidden rounded-xl bg-popover p-1 shadow-lg ring-1 ring-foreground/10"
            >
              {options.map((person, i) => (
                <button
                  key={person.userId}
                  type="button"
                  role="option"
                  aria-selected={i === mentionIndex}
                  /* mousedown keeps focus in the box, so the caret is still known */
                  onMouseDown={(e) => {
                    e.preventDefault();
                    choose(person);
                  }}
                  className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] ${i === mentionIndex ? "bg-foreground/10" : "hover:bg-foreground/[0.06]"}`}
                >
                  <Avatar name={person.name} />
                  <span className="truncate">{person.name}</span>
                </button>
              ))}
            </div>
          )}
          <div className="rounded-xl bg-foreground/[0.05] p-2 ring-1 ring-foreground/[0.06] focus-within:ring-glow/50">
            {replyTo && (
              <div className="mb-1.5 flex items-center gap-1 px-1 text-[11px] text-muted-foreground">
                <span className="min-w-0 truncate">
                  Replying to{" "}
                  <span className="text-foreground">{replyTo.authorName}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setReplyTo(null)}
                  aria-label="Cancel reply"
                  className="ml-auto rounded p-0.5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="size-3" />
                </button>
              </div>
            )}
            <div className="flex items-end gap-1.5">
              <textarea
                ref={input}
                value={draft}
                rows={1}
                maxLength={MAX_COMMENT_LENGTH}
                onChange={(e) => {
                  setDraft(e.target.value);
                  readMention(e.target);
                }}
                onClick={(e) => readMention(e.currentTarget)}
                onBlur={() => setMention(null)}
                role="combobox"
                aria-expanded={options.length > 0}
                aria-controls="comment-mentions"
                aria-autocomplete="list"
                onKeyDown={(e) => {
                  if (options.length > 0) {
                    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                      e.preventDefault();
                      const step = e.key === "ArrowDown" ? 1 : -1;
                      setMentionIndex(
                        (i) => (i + step + options.length) % options.length,
                      );
                      return;
                    }
                    if (e.key === "Enter" || e.key === "Tab") {
                      e.preventDefault();
                      choose(options[mentionIndex]);
                      return;
                    }
                    if (e.key === "Escape") {
                      e.preventDefault();
                      setMention(null);
                      return;
                    }
                  }
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send();
                  }
                  if (e.key === "Escape" && replyTo) setReplyTo(null);
                }}
                placeholder={
                  replyTo ? "Write a reply" : "Add a comment (@ to tag)"
                }
                aria-label={replyTo ? "Write a reply" : "Add a comment"}
                className="field-sizing-content max-h-28 min-h-8 flex-1 resize-none bg-transparent px-1 py-1.5 text-[13px] placeholder:text-muted-foreground focus:outline-none"
              />
              <Button
                size="icon-sm"
                onClick={() => void send()}
                disabled={!draft.trim() || sending}
                aria-label={replyTo ? "Send reply" : "Send comment"}
                className="rounded-lg"
              >
                {sending ? <Loader2 className="animate-spin" /> : <ArrowUp />}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
