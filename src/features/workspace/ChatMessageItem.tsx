"use client";

import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  FileText,
  Lightbulb,
  Loader2,
  Paperclip,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { memo, useCallback, useState } from "react";
import { toast } from "sonner";
import { Markdown } from "@/components/Markdown";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { ChatMessage, Citation, Feedback } from "@/types";

const fileChip =
  "inline-flex max-w-56 items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 text-xs text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function InlineCitation({
  index,
  citation,
  onOpenFile,
}: {
  index: number;
  citation: Citation | undefined;
  onOpenFile: (fileId: string) => void;
}) {
  if (!citation) return null;
  const where = citation.page
    ? `Page ${citation.page}`
    : (citation.section ?? "");
  return (
    <span className="group relative mx-0.5 inline-block align-baseline">
      <button
        type="button"
        onClick={() => onOpenFile(citation.fileId)}
        aria-label={`Source ${index}: ${citation.fileName}`}
        className="inline-flex h-5 items-center gap-1 rounded-md bg-muted px-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <FileText className="size-3.5" />
        {index}
      </button>
      <span
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-0 z-30 mb-2 block w-64 rounded-xl border border-border bg-popover p-3 text-left opacity-0 transition-opacity duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
      >
        <span className="block truncate text-xs font-medium">
          {citation.fileName}
        </span>
        {where && (
          <span className="block text-xs text-muted-foreground">{where}</span>
        )}
        {citation.snippet && (
          <span className="mt-1.5 line-clamp-4 block text-xs leading-5 text-muted-foreground">
            {citation.snippet}
          </span>
        )}
      </span>
    </span>
  );
}

function Steps({
  message,
  generating,
  onOpenFile,
}: {
  message: ChatMessage;
  generating: boolean;
  onOpenFile: (fileId: string) => void;
}) {
  const [thoughtOpen, setThoughtOpen] = useState(false);
  const thought = message.steps?.thought;
  const viewed = message.steps?.viewed ?? [];
  if (!generating && !thought && viewed.length === 0) return null;

  return (
    <div className="space-y-2 text-sm text-muted-foreground">
      {thought && (
        <div>
          <button
            type="button"
            aria-expanded={thoughtOpen}
            onClick={() => setThoughtOpen((open) => !open)}
            className="flex items-center gap-2 rounded outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Lightbulb className="size-4" />
            Thought
            {thoughtOpen ? (
              <ChevronDown className="size-3.5" />
            ) : (
              <ChevronRight className="size-3.5" />
            )}
          </button>
          {thoughtOpen && (
            <p className="ml-6 mt-1.5 border-l border-border pl-3 text-[13px] leading-6">
              {thought}
            </p>
          )}
        </div>
      )}
      {viewed.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Eye className="size-4" />
          <span>Viewed</span>
          {viewed.map((file) => (
            <button
              key={file.fileId}
              type="button"
              onClick={() => onOpenFile(file.fileId)}
              className={fileChip}
            >
              <FileText className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate">{file.title}</span>
            </button>
          ))}
        </div>
      )}
      {generating && (
        <output className="flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" />
          <span className="shimmer-text">Generating...</span>
        </output>
      )}
    </div>
  );
}

function Sources({
  message,
  onOpenFile,
}: {
  message: ChatMessage;
  onOpenFile: (fileId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const sources = message.sources ?? [];
  if (sources.length === 0) return null;
  const shown = open ? sources : sources.slice(0, 2);

  return (
    <div className="space-y-1">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex items-center gap-1 rounded text-xs text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        {sources.length} {sources.length === 1 ? "result" : "results"}
        {sources.length > 2 &&
          (open ? (
            <ChevronDown className="size-3.5" />
          ) : (
            <ChevronRight className="size-3.5" />
          ))}
      </button>
      <ul>
        {shown.map((source) => (
          <li key={source.fileId}>
            <button
              type="button"
              onClick={() => onOpenFile(source.fileId)}
              className="flex w-full items-center gap-2.5 rounded-lg px-1 py-1.5 text-left text-sm text-foreground/90 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <FileText className="size-4 shrink-0 text-muted-foreground" />
              <span className="truncate">{source.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const ChatMessageItem = memo(function ChatMessageItem({
  message,
  onOpenFile,
  onFeedback,
  onRegenerate,
  onMentorHelp,
}: {
  message: ChatMessage;
  onOpenFile: (fileId: string) => void;
  onFeedback: (messageId: string, value: Feedback, comment?: string) => void;
  onRegenerate: (messageId: string) => void;
  onMentorHelp: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [commentOpen, setCommentOpen] = useState(false);
  const [comment, setComment] = useState("");

  const renderCitation = useCallback(
    (n: number) => (
      <InlineCitation
        index={n}
        citation={message.citations[n - 1]}
        onOpenFile={onOpenFile}
      />
    ),
    [message.citations, onOpenFile],
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        message.content.replace(/\s*\[\[\d+\]\]/g, ""),
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy.");
    }
  };

  if (message.role === "user") {
    return (
      <div className="flex flex-col items-end gap-1.5">
        {message.scope && (
          <button
            type="button"
            onClick={() => onOpenFile(message.scope?.fileId ?? "")}
            className="inline-flex max-w-72 items-center gap-1.5 rounded-lg bg-glow/15 px-2.5 py-1 text-xs text-foreground transition-colors hover:bg-glow/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <FileText className="size-3.5 shrink-0" />
            <span className="truncate">{message.scope.title}</span>
          </button>
        )}
        {message.attachments?.map((file) => (
          <span
            key={file.name}
            className="inline-flex max-w-72 items-center gap-1.5 rounded-lg bg-muted/70 px-2.5 py-1 text-xs text-muted-foreground"
          >
            <Paperclip className="size-3.5 shrink-0" />
            <span className="truncate">{file.name}</span>
          </span>
        ))}
        <div className="max-w-[85%] rounded-3xl bg-muted px-4 py-2.5 text-[15px] leading-6">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    );
  }

  const generating = message.status === "streaming";
  /* No text and nothing matched: the "couldn't find this" card. With text it
     is a direct reply that is not from the files: shown normally, with a note
     and without sources. */
  const hasText = message.content.trim().length > 0;
  const ungrounded = !message.grounded && !generating && !hasText;
  const general = !message.grounded && !generating && hasText;

  return (
    /* @info - No entrance animation: the streamed answer is swapped for the saved
       one with a new id, and a fade would make it blink. */
    <div className="group/message mx-auto w-full max-w-[70ch] space-y-4">
      <Steps
        message={message}
        generating={generating}
        onOpenFile={onOpenFile}
      />

      {ungrounded ? (
        <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 px-4 py-3">
          <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
            I couldn&apos;t find this in the workspace files.
          </p>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Try asking about a specific file, or write the question for your
            mentor instead.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={onMentorHelp}
            className="mt-3 gap-1.5"
          >
            <Lightbulb className="size-3.5" />
            Help me write a question for my mentor
          </Button>
        </div>
      ) : (
        message.content && (
          <div className="break-words text-[15px] leading-[1.6]">
            <Markdown
              content={message.content}
              renderCitation={renderCitation}
            />
          </div>
        )
      )}

      {message.status === "error" && (
        <p className="text-sm text-destructive" role="alert">
          This answer failed. Try regenerating it.
        </p>
      )}

      {general && message.status !== "error" && (
        <p className="text-xs text-muted-foreground italic">
          Not from your workspace files.
        </p>
      )}

      {!generating && !ungrounded && !general && (
        <Sources message={message} onOpenFile={onOpenFile} />
      )}

      {!generating && !ungrounded && (
        <div className="-ml-1.5 flex items-center gap-0.5 opacity-100 transition-opacity duration-150 sm:opacity-0 sm:group-focus-within/message:opacity-100 sm:group-hover/message:opacity-100">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={copy}
            aria-label="Copy answer"
          >
            {copied ? (
              <Check className="text-emerald-700 dark:text-emerald-400" />
            ) : (
              <Copy />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onFeedback(message.id, "up")}
            aria-label="Good answer"
            aria-pressed={message.feedback === "up"}
            className={cn(
              message.feedback === "up" &&
                "text-emerald-700 dark:text-emerald-400",
            )}
          >
            <ThumbsUp />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setCommentOpen(true)}
            aria-label="Bad answer"
            aria-pressed={message.feedback === "down"}
            className={cn(message.feedback === "down" && "text-destructive")}
          >
            <ThumbsDown />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onRegenerate(message.id)}
            aria-label="Regenerate answer"
          >
            <RefreshCw />
          </Button>
        </div>
      )}

      <Dialog open={commentOpen} onOpenChange={setCommentOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="text-base">What went wrong?</DialogTitle>
            <DialogDescription className="text-[13px]">
              Optional. Your note helps improve the answers for this workspace.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            id={`feedback-comment-${message.id}`}
            name="feedback-comment"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="Missing the page I needed, wrong section, too long..."
            className="min-h-[90px]"
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCommentOpen(false)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                onFeedback(message.id, "down", comment.trim() || undefined);
                setCommentOpen(false);
                toast.success("Thanks, noted.");
              }}
            >
              Send feedback
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
});
