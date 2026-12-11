"use client";

import { Copy, Link2, Mic, Upload } from "lucide-react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface Action {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}

/* @info - One drop zone, two homes. "overlay" covers the composer while a file is
   dragged over the window (everyone, chat-only attachments). "panel" fills
   the file sidebar, which only admins are given because it feeds the knowledge base.
   The caller decides who sees it; this component enforces nothing about roles. */
export function UploadDropZone({
  variant,
  title,
  hint,
  onFiles,
  onAddLink,
  onRecord,
  onImport,
  className,
}: {
  variant: "overlay" | "panel";
  /** panel only: what dropping here does */
  title?: string;
  hint?: string;
  onFiles: (files: File[]) => void;
  onAddLink?: () => void;
  onRecord?: () => void;
  onImport?: () => void;
  className?: string;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState(false);
  const [count, setCount] = useState(1);
  const overlay = variant === "overlay";
  const panel = variant === "panel";
  const active = overlay || panel || over;

  const actions: Action[] = [
    {
      label: "Upload files",
      icon: <Upload className="size-4" />,
      onClick: () => inputRef.current?.click(),
    },
    ...(onRecord
      ? [
          {
            label: "Record audio",
            icon: <Mic className="size-4" />,
            onClick: onRecord,
          },
        ]
      : []),
    ...(onAddLink
      ? [
          {
            label: "Add a link",
            icon: <Link2 className="size-4" />,
            onClick: onAddLink,
          },
        ]
      : []),
    ...(onImport
      ? [
          {
            label: "Import from workspace files",
            icon: <Copy className="size-4" />,
            onClick: onImport,
          },
        ]
      : []),
  ];

  return (
    <section
      aria-label="Upload files"
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
        if (pillRef.current) {
          pillRef.current.style.transform = `translate(${event.clientX + 14}px, ${event.clientY + 14}px)`;
        }
        const next = event.dataTransfer.items.length || 1;
        if (next !== count) setCount(next);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        const files = Array.from(event.dataTransfer.files);
        if (files.length > 0) onFiles(files);
      }}
      className={cn(
        "relative flex flex-col items-center justify-center text-center",
        overlay
          ? "min-h-44 rounded-3xl bg-card/90 px-6 py-8 backdrop-blur-md"
          : "rounded-2xl bg-background/85 px-4 py-6 backdrop-blur-sm",
        className,
      )}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full overflow-visible"
      >
        <rect
          x="1"
          y="1"
          rx={overlay ? 23 : 15}
          className={cn(
            "h-[calc(100%-2px)] w-[calc(100%-2px)] fill-glow/5 stroke-[1.5]",
            active ? "drop-dash stroke-glow" : "stroke-border",
          )}
          strokeDasharray="4 8"
          strokeLinecap="round"
        />
      </svg>

      <input
        id={inputId}
        ref={inputRef}
        type="file"
        multiple
        className="sr-only"
        aria-label="Choose files to upload"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          if (files.length > 0) onFiles(files);
          event.target.value = "";
        }}
      />

      {panel ? (
        <>
          <span className="flex size-12 items-center justify-center rounded-full bg-glow/15 text-glow">
            <Upload className="size-5" />
          </span>
          <p className="mt-3 text-sm font-medium">{title}</p>
          <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
        </>
      ) : (
        <>
          <p className="text-xl font-medium">
            Drop anything here or{" "}
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              browse
            </button>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Attached to this chat only. Docs, PDFs, images, audio &amp; links
          </p>
          <div className="mt-5 flex gap-3">
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                aria-label={action.label}
                title={action.label}
                onClick={action.onClick}
                className="flex size-11 items-center justify-center rounded-full bg-muted text-foreground transition-all duration-150 hover:bg-accent active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {action.icon}
              </button>
            ))}
          </div>
        </>
      )}

      {overlay && over && (
        <div
          ref={pillRef}
          className="pointer-events-none fixed left-0 top-0 z-[60] rounded-md bg-glow px-2.5 py-1 text-xs font-medium text-white"
        >
          {count === 1 ? "1 file" : `${count} files`}
        </div>
      )}
    </section>
  );
}
