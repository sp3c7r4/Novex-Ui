"use client";

import {
  Check,
  Download,
  Loader2,
  MessageSquare,
  RotateCw,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { downloadBlob } from "@/lib/chat-docx";
import { downloadFile } from "@/services/files";
import { formatBytes, type WorkspaceFile } from "@/types";
import { FileStatusBadge, TYPE_STYLE } from "./FileTile";

/* TODO(backend): stream the real file from GET /workspaces/:id/files/:fileId/content
   and render it here. Until then this shows only the metadata. */
export function FilePreviewDialog({
  file,
  open,
  onOpenChange,
  onAskAbout,
  onReupload,
}: {
  file: WorkspaceFile | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAskAbout: (file: WorkspaceFile) => void;
  /** admins only; replaces a failed file with a fresh upload */
  onReupload?: (old: WorkspaceFile, file: File) => Promise<void>;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const [retrying, setRetrying] = useState(false);
  const failed = file?.status === "failed";

  /* TODO(backend): replace with GET /workspaces/:id/files/:fileId/content. The mock
     keeps no file bytes, so this saves a demo note, not the original. */
  const download = async (target: WorkspaceFile) => {
    try {
      downloadBlob(await downloadFile(target), target.name);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not download the file.",
      );
    }
  };

  const ready = file?.status === "ready";
  const ask = file && (
    <Button
      disabled={!ready}
      onClick={() => {
        onAskAbout(file);
        onOpenChange(false);
      }}
      className="w-full sm:w-auto"
    >
      <MessageSquare />
      Ask about this file
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* @info - Same shell as the share window: card colour, faint edge, actions in
          a footer strip that stacks full width on phones. */}
      <DialogContent className="max-w-[calc(100%-2rem)] gap-0 border-0 bg-card p-0 ring-1 ring-foreground/[0.08] sm:max-w-[440px]">
        <div className="flex gap-4 p-6 pr-12">
          {file && (
            <span className="relative flex h-16 w-[52px] shrink-0 items-end justify-center rounded-lg border border-border/60 bg-background pb-1.5">
              <span className="absolute top-0 right-0 size-3.5 rounded-tr-lg rounded-bl-md border-b border-l border-border/60 bg-muted" />
              <span
                className={`rounded px-1 text-[11px] font-semibold tracking-wide uppercase ${TYPE_STYLE[file.type]}`}
              >
                {file.type}
              </span>
            </span>
          )}
          <DialogHeader className="min-w-0 space-y-1 text-left">
            <DialogTitle className="line-clamp-2 text-base leading-snug break-words">
              {file?.name ?? "File"}
            </DialogTitle>
            <DialogDescription className="text-[13px]">
              {file
                ? `${formatBytes(file.sizeBytes)}${file.pages ? ` · ${file.pages} pages` : ""}`
                : null}
            </DialogDescription>
            {file && (
              <div className="pt-1.5 text-xs">
                {ready ? (
                  <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <Check className="size-3.5" />
                    Ready. The assistant can search it.
                  </span>
                ) : (
                  <FileStatusBadge status={file.status} />
                )}
              </div>
            )}
          </DialogHeader>
        </div>

        {file && (
          <>
            {failed && (
              <p className="-mt-2 px-6 pb-5 text-[13px] leading-5 text-muted-foreground">
                {onReupload
                  ? "This file could not be read. Upload it again to make it searchable."
                  : "This file could not be read. Ask an admin to upload it again."}
              </p>
            )}
            <div className="flex flex-col-reverse gap-2 bg-secondary/40 px-6 py-4 sm:flex-row sm:justify-end sm:rounded-b-lg">
              <Button
                variant="secondary"
                onClick={() => void download(file)}
                className="w-full sm:w-auto"
              >
                <Download />
                Download
              </Button>
              {failed && onReupload ? (
                <>
                  <input
                    ref={picker}
                    type="file"
                    className="sr-only"
                    tabIndex={-1}
                    aria-label="Choose a file to upload again"
                    onChange={async (event) => {
                      const next = event.target.files?.[0];
                      event.target.value = "";
                      if (!next) return;
                      setRetrying(true);
                      try {
                        await onReupload(file, next);
                        onOpenChange(false);
                      } finally {
                        setRetrying(false);
                      }
                    }}
                  />
                  <Button
                    disabled={retrying}
                    onClick={() => picker.current?.click()}
                    className="w-full sm:w-auto"
                  >
                    {retrying ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <RotateCw />
                    )}
                    Upload again
                  </Button>
                </>
              ) : (
                ask
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
