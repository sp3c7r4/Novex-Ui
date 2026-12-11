"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUp,
  Check,
  ChevronDown,
  FileText,
  Link2,
  Loader2,
  Mic,
  MoreHorizontal,
  Paperclip,
  Plus,
  RotateCw,
  Search,
  Square,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAttachments } from "@/hooks/useAttachments";
import { useFileDrag } from "@/hooks/useFileDrag";
import { cn } from "@/lib/utils";
import {
  CHAT_MODES,
  type ChatMode,
  type ComposerAttachment,
  type WorkspaceFile,
} from "@/types";
import { UploadDropZone } from "./UploadDropZone";

const MAX_HEIGHT = 200;

const chipClass =
  "inline-flex max-w-56 items-center gap-1.5 rounded-lg bg-background/60 py-1 pl-2 pr-1 text-xs";

function AttachmentChip({
  item,
  onRemove,
  onRetry,
}: {
  item: ComposerAttachment;
  onRemove: () => void;
  onRetry: () => void;
}) {
  return (
    <span
      className={cn(
        chipClass,
        item.status === "failed" && "border-destructive/40",
      )}
    >
      {item.status === "uploading" ? (
        <Loader2 className="size-3.5 shrink-0 animate-spin text-muted-foreground" />
      ) : item.status === "failed" ? (
        <X className="size-3.5 shrink-0 text-destructive" />
      ) : item.kind === "link" ? (
        <Link2 className="size-3.5 shrink-0 text-muted-foreground" />
      ) : (
        <Check className="size-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
      )}
      <span className="truncate">{item.name}</span>
      {item.status === "uploading" && (
        <span className="shrink-0 tabular-nums text-muted-foreground">
          {item.progress}%
        </span>
      )}
      {item.status === "failed" && (
        <button
          type="button"
          onClick={onRetry}
          aria-label={`Retry ${item.name}`}
          className="flex shrink-0 items-center gap-1 rounded px-1 text-destructive hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <RotateCw className="size-3.5" />
          Retry
        </button>
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${item.name}`}
        className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="size-3.5" />
      </button>
    </span>
  );
}

export function ChatComposer({
  files,
  streaming,
  onSend,
  onStop,
  value,
  onValueChange,
  mentionFileId,
  onMentionChange,
  disabled,
}: {
  files: WorkspaceFile[];
  streaming: boolean;
  onSend: (
    text: string,
    mode: ChatMode,
    mentionFileId: string | null,
    attachments: { name: string }[],
  ) => void;
  onStop: () => void;
  value: string;
  onValueChange: (value: string) => void;
  mentionFileId: string | null;
  onMentionChange: (fileId: string | null) => void;
  disabled?: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<ChatMode>("explain");
  const [useSources, setUseSources] = useState(true);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkValue, setLinkValue] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);

  const dragging = useFileDrag();
  const attachments = useAttachments();
  const uploading = attachments.items.some(
    (item) => item.status === "uploading",
  );

  const readyFiles = files.filter((file) => file.status === "ready");
  const scopeFile = files.find((file) => file.id === mentionFileId);
  const suggestions =
    mentionQuery === null
      ? []
      : readyFiles.filter((file) =>
          file.name.toLowerCase().includes(mentionQuery.toLowerCase()),
        );
  const canSend = Boolean(value.trim()) && !uploading && !disabled;
  const modeLabel = CHAT_MODES.find((item) => item.value === mode)?.label;

  // Auto-grow up to MAX_HEIGHT, then scroll.
  // biome-ignore lint/correctness/useExhaustiveDependencies: resize whenever the text changes
  useEffect(() => {
    const node = textareaRef.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${Math.min(node.scrollHeight, MAX_HEIGHT)}px`;
  }, [value]);

  const detectMention = (text: string) => {
    const match = /(?:^|\s)@([\w.\- ]*)$/.exec(text);
    if (!match) {
      setMentionQuery(null);
      return;
    }
    setMentionQuery(match[1]);
    setMentionIndex(0);
  };

  const choose = (file: WorkspaceFile) => {
    onValueChange(value.replace(/@([\w.\- ]*)$/, `@${file.name} `));
    onMentionChange(file.id);
    setMentionQuery(null);
    textareaRef.current?.focus();
  };

  const startMention = () => {
    const next = value && !value.endsWith(" ") ? `${value} @` : `${value}@`;
    onValueChange(next);
    detectMention(next);
    textareaRef.current?.focus();
  };

  const clearScope = () => {
    if (scopeFile) {
      onValueChange(value.replace(`@${scopeFile.name}`, "").trimStart());
    }
    onMentionChange(null);
  };

  const submit = () => {
    if (!canSend || streaming) return;
    onSend(
      value,
      mode,
      mentionFileId,
      attachments.items
        .filter((item) => item.status === "ready")
        .map((item) => ({ name: item.name })),
    );
    attachments.clear();
  };

  const submitLink = () => {
    try {
      const url = new URL(linkValue.trim());
      if (url.protocol !== "https:" && url.protocol !== "http:")
        throw new Error();
      attachments.addLink(url.toString());
      setLinkValue("");
      setLinkError(null);
      setLinkOpen(false);
    } catch {
      setLinkError("Enter a full link, like https://example.com/page");
    }
  };

  /* TODO(backend): real dictation (MediaRecorder + transcription endpoint). */
  const dictate = () => toast.info("Dictation is not connected yet.");

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (suggestions.length > 0 && mentionQuery !== null) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setMentionIndex((index) => (index + 1) % suggestions.length);
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setMentionIndex(
          (index) => (index - 1 + suggestions.length) % suggestions.length,
        );
        return;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault();
        choose(suggestions[mentionIndex]);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        setMentionQuery(null);
        return;
      }
    }

    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      submit();
    }
  };

  const iconBtn =
    "size-9 rounded-full text-muted-foreground hover:text-foreground";

  return (
    <div className="relative">
      <AnimatePresence>
        {dragging && (
          <>
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="pointer-events-none fixed inset-0 z-40 bg-background/70 backdrop-blur-[2px]"
            />
            <motion.div
              key="zone"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="absolute inset-x-0 bottom-0 z-50"
            >
              <UploadDropZone
                variant="overlay"
                onFiles={attachments.addFiles}
                onAddLink={() => setLinkOpen(true)}
                onRecord={dictate}
                onImport={startMention}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {suggestions.length > 0 && mentionQuery !== null && (
        <div
          role="listbox"
          aria-label="Mention a file"
          className="absolute bottom-full left-0 z-20 mb-2 w-full max-w-sm overflow-hidden rounded-xl border border-border/60 bg-popover"
        >
          {suggestions.map((file, index) => (
            <button
              key={file.id}
              type="button"
              role="option"
              aria-selected={index === mentionIndex}
              onMouseDown={(event) => {
                event.preventDefault();
                choose(file);
              }}
              onMouseEnter={() => setMentionIndex(index)}
              className={cn(
                "flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] transition-colors",
                index === mentionIndex ? "bg-muted" : "hover:bg-muted/50",
              )}
            >
              <FileText className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate">{file.name}</span>
            </button>
          ))}
        </div>
      )}

      <div className="rounded-3xl bg-secondary transition-shadow duration-200 focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--glow)_14%,transparent)]">
        {(scopeFile || attachments.items.length > 0) && (
          <div className="flex flex-wrap gap-1.5 px-4 pt-3">
            {scopeFile && (
              <span className={chipClass}>
                <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{scopeFile.name}</span>
                <button
                  type="button"
                  onClick={clearScope}
                  aria-label={`Remove ${scopeFile.name} from this question`}
                  className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="size-3.5" />
                </button>
              </span>
            )}
            {attachments.items.map((item) => (
              <AttachmentChip
                key={item.id}
                item={item}
                onRemove={() => attachments.remove(item.id)}
                onRetry={() => attachments.retry(item.id)}
              />
            ))}
          </div>
        )}

        {linkOpen && (
          <form
            className="px-4 pt-3"
            onSubmit={(event) => {
              event.preventDefault();
              submitLink();
            }}
          >
            <div className="flex items-center gap-2">
              <Input
                id="chat-link"
                name="chat-link"
                autoFocus
                value={linkValue}
                onChange={(event) => setLinkValue(event.target.value)}
                placeholder="https://example.com/page"
                aria-label="Link to add"
                aria-invalid={Boolean(linkError)}
                className="h-8 text-[13px]"
              />
              <Button type="submit" size="sm">
                Add
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Cancel adding a link"
                onClick={() => {
                  setLinkOpen(false);
                  setLinkError(null);
                }}
              >
                <X className="size-4" />
              </Button>
            </div>
            {linkError && (
              <p className="mt-1 text-xs text-destructive" role="alert">
                {linkError}
              </p>
            )}
          </form>
        )}

        <Textarea
          ref={textareaRef}
          id="chat-input"
          name="chat-input"
          rows={1}
          value={value}
          disabled={disabled}
          placeholder="Ask Novex anything about this workspace..."
          aria-label="Message the assistant"
          aria-describedby="chat-hint"
          onChange={(event) => {
            onValueChange(event.target.value);
            detectMention(event.target.value);
            if (mentionFileId && !event.target.value.includes("@")) {
              onMentionChange(null);
            }
          }}
          onKeyDown={handleKeyDown}
          className="min-h-12 resize-none border-0 bg-transparent px-5 py-3.5 text-[15px] leading-6 shadow-none focus-visible:ring-0"
        />

        <div className="flex items-center gap-1 px-3 pb-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className={iconBtn}
                aria-label="Add to message"
              >
                <Plus className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="top" className="w-56">
              <DropdownMenuItem onSelect={() => pickerRef.current?.click()}>
                <Paperclip className="size-4" />
                Attach a file
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setLinkOpen(true)}>
                <Link2 className="size-4" />
                Add a link
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={startMention}>
                <FileText className="size-4" />
                Ask about a workspace file
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <input
            ref={pickerRef}
            type="file"
            multiple
            className="sr-only"
            aria-label="Choose files to attach"
            tabIndex={-1}
            onChange={(event) => {
              attachments.addFiles(Array.from(event.target.files ?? []));
              event.target.value = "";
            }}
          />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                aria-label={`Mode: ${modeLabel}`}
                className="h-8 gap-1 rounded-full bg-background/50 px-3 text-xs font-medium"
              >
                {modeLabel}
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="top" className="w-56">
              <DropdownMenuRadioGroup
                value={mode}
                onValueChange={(next) => setMode(next as ChatMode)}
              >
                {CHAT_MODES.map((item) => (
                  <DropdownMenuRadioItem key={item.value} value={item.value}>
                    {item.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* TODO(backend): send useSources so retrieval can be switched off */}
          <Button
            variant="ghost"
            aria-label="Search workspace files"
            aria-pressed={useSources}
            onClick={() => setUseSources((current) => !current)}
            className={cn(
              iconBtn,
              "hidden sm:inline-flex",
              useSources && "bg-glow/15 text-glow hover:text-glow",
            )}
          >
            <Search className="size-4" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className={iconBtn}
                aria-label="More options"
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="top" className="w-56">
              <DropdownMenuCheckboxItem
                checked={useSources}
                onCheckedChange={setUseSources}
                className="sm:hidden"
              >
                Search workspace files
              </DropdownMenuCheckboxItem>
              <DropdownMenuItem onSelect={dictate} className="sm:hidden">
                <Mic className="size-4" />
                Dictate
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={attachments.items.length === 0}
                onSelect={attachments.clear}
              >
                <X className="size-4" />
                Clear attachments
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="ml-auto flex items-center gap-1.5">
            <Button
              variant="ghost"
              aria-label="Dictate"
              onClick={dictate}
              className={cn(iconBtn, "hidden sm:inline-flex")}
            >
              <Mic className="size-4" />
            </Button>
            {streaming ? (
              <Button
                type="button"
                size="icon-sm"
                onClick={onStop}
                aria-label="Stop generating"
                className="size-9 rounded-full"
              >
                <Square className="size-3.5 fill-current" />
              </Button>
            ) : (
              <Button
                type="button"
                size="icon-sm"
                onClick={submit}
                disabled={!canSend}
                aria-label="Send message"
                className="size-9 rounded-full transition-transform active:scale-95"
              >
                <ArrowUp className="size-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      <p
        id="chat-hint"
        className="mt-2.5 px-4 text-center text-xs text-muted-foreground"
      >
        Answers about your files come only from them, with sources. Other
        replies are marked. Novex may make mistakes.
      </p>
    </div>
  );
}
