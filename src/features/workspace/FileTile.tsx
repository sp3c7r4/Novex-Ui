"use client";

import { Loader2, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { WorkspaceFile } from "@/types";
import { formatBytes } from "@/types";

export function FileStatusBadge({
  status,
}: {
  status: WorkspaceFile["status"];
}) {
  // Ready is the normal state, so it shows nothing. Only problems get a mark.
  if (status === "ready") return null;
  if (status === "processing") {
    return (
      <span className="flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400">
        <Loader2 className="size-3.5 animate-spin" />
        Processing
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 text-xs text-destructive">
      <TriangleAlert className="size-3.5" />
      Failed
    </span>
  );
}

/* @info - Per-type tint for the sheet icon. Uses the palette the status badges
   already use (red, blue glow, amber) so no new colors are introduced. */
export const TYPE_STYLE: Record<WorkspaceFile["type"], string> = {
  pdf: "bg-destructive/15 text-destructive",
  docx: "bg-glow/15 text-glow",
  pptx: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  md: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  txt: "bg-muted text-muted-foreground",
};

export function FileTile({
  file,
  highlighted,
  progress,
  onOpen,
}: {
  file: WorkspaceFile;
  highlighted?: boolean;
  /** when set, the tile is an upload in flight: it shows the percentage */
  progress?: number;
  onOpen?: () => void;
}) {
  const sending = progress !== undefined;
  return (
    <button
      type="button"
      onClick={sending ? undefined : onOpen}
      aria-current={highlighted || undefined}
      aria-busy={sending || undefined}
      title={file.name}
      className={cn(
        "group flex min-w-0 flex-col items-center rounded-xl border border-transparent px-2 pb-2.5 pt-3 text-center transition-colors duration-150 hover:border-border/60 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        highlighted && "border-glow/40 bg-glow/5",
        sending &&
          "cursor-default hover:border-transparent hover:bg-transparent",
      )}
    >
      <span className="relative flex h-16 w-[52px] items-end justify-center rounded-lg border border-border/60 bg-card pb-1.5 transition-transform duration-150 group-hover:-translate-y-0.5">
        <span className="absolute right-0 top-0 size-3.5 rounded-bl-md rounded-tr-lg border-b border-l border-border/60 bg-muted" />
        <span
          className={cn(
            "rounded px-1 text-[11px] font-semibold uppercase tracking-wide",
            TYPE_STYLE[file.type],
          )}
        >
          {file.type}
        </span>
      </span>
      <span className="mt-2.5 line-clamp-2 w-full break-words text-xs leading-snug">
        {file.name}
      </span>
      <span className="mt-1 text-xs text-muted-foreground">
        {formatBytes(file.sizeBytes)}
        {file.pages ? ` · ${file.pages} pp` : ""}
      </span>
      {sending ? (
        <span className="mt-1.5 block h-4 w-full">
          <span className="block h-1 w-full overflow-hidden rounded-full bg-muted">
            <span
              className="block h-full rounded-full bg-glow transition-[width] duration-200"
              style={{ width: `${Math.max(2, progress)}%` }}
            />
          </span>
          <span className="mt-1 block text-xs tabular-nums text-muted-foreground">
            {progress}%
          </span>
        </span>
      ) : (
        file.status !== "ready" && (
          <span className="mt-1.5 flex h-4 items-center">
            <FileStatusBadge status={file.status} />
          </span>
        )
      )}
    </button>
  );
}
