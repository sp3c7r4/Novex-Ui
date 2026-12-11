"use client";

import {
  Check,
  Copy,
  FileDown,
  FileText,
  FileType2,
  Globe,
  Loader2,
  Lock,
  MessageSquare,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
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
import { chatToDocx, downloadBlob } from "@/lib/chat-docx";
import {
  chatToMarkdown,
  exportDate,
  exportEntries,
  exportFileName,
} from "@/lib/chat-export";
import { cn } from "@/lib/utils";
import { setShareAccess } from "@/services/shares";
import type {
  ChatMessage,
  ChatThread,
  ShareAccess,
  ThreadShare,
  Workspace,
} from "@/types";

const OPTIONS: {
  value: ShareAccess;
  icon: typeof Lock;
  title: string;
  hint: (workspace: string) => string;
}[] = [
  {
    value: "private",
    icon: Lock,
    title: "Private",
    hint: () => "Only you. The link is off.",
  },
  {
    value: "members",
    icon: Users,
    title: "Workspace members",
    hint: (workspace) => `People in ${workspace} who sign in.`,
  },
  {
    value: "public",
    icon: Globe,
    title: "Anyone with the link",
    hint: () => "No sign-in needed.",
  },
];

export const SHARE_LABEL: Record<ShareAccess, string> = {
  private: "Private",
  members: "Members",
  public: "Public",
};

/* @info - Admin only. The button is hidden for members, and setShareAccess refuses
   them too; the real server must refuse them as well. */
export function ShareDialog({
  open,
  onOpenChange,
  workspace,
  thread,
  messages,
  viewerId,
  share,
  onShareChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspace: Workspace;
  thread: ChatThread | null;
  messages: ChatMessage[];
  viewerId: string;
  share: ThreadShare | null;
  onShareChange: (share: ThreadShare) => void;
}) {
  const [saving, setSaving] = useState<ShareAccess | null>(null);
  const [copied, setCopied] = useState(false);
  const [wordBusy, setWordBusy] = useState(false);
  const [printing, setPrinting] = useState(false);

  const access = share?.access ?? "private";
  const empty = !thread || exportEntries(messages).length === 0;
  const title = thread?.title ?? "Chat";
  const link =
    share && typeof window !== "undefined"
      ? `${window.location.origin}/share/${share.token}`
      : "";
  const exportInput = () => ({
    title,
    workspaceName: workspace.name,
    exportedAt: new Date(),
    messages,
  });

  const changeAccess = async (next: ShareAccess) => {
    if (!thread || next === access || saving) return;
    setSaving(next);
    try {
      onShareChange(
        await setShareAccess({
          threadId: thread.id,
          workspaceId: workspace.workspaceId,
          viewerId,
          access: next,
        }),
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not change sharing.",
      );
    } finally {
      setSaving(null);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy the link.");
    }
  };

  const downloadMarkdown = () => {
    downloadBlob(
      new Blob([chatToMarkdown(exportInput())], { type: "text/markdown" }),
      exportFileName(title, "md"),
    );
  };

  const downloadWord = async () => {
    setWordBusy(true);
    try {
      downloadBlob(
        await chatToDocx(exportInput()),
        exportFileName(title, "docx"),
      );
    } catch {
      toast.error("Could not build the Word file.");
    } finally {
      setWordBusy(false);
    }
  };

  /* @info - PDF goes through the browser's print dialog ("Save as PDF"): no extra
     package, and the text stays selectable. The page title becomes the file name. */
  useEffect(() => {
    if (!printing) return;
    const previous = document.title;
    document.title = exportFileName(title, "pdf").replace(/\.pdf$/, "");
    const done = () => {
      document.title = previous;
      setPrinting(false);
    };
    window.addEventListener("afterprint", done, { once: true });
    const frame = requestAnimationFrame(() => window.print());
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("afterprint", done);
      document.title = previous;
    };
  }, [printing, title]);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        {/* @info - Card colour plus a faint edge: the page colour disappears into the
            dimmed backdrop. */}
        <DialogContent className="max-w-[calc(100%-2rem)] gap-0 border-0 bg-card p-0 ring-1 ring-foreground/[0.08] sm:max-w-[500px]">
          <DialogHeader className="px-6 pt-6 pb-5 text-left">
            <DialogTitle className="text-base">Share chat</DialogTitle>
            <DialogDescription className="truncate text-[13px]">
              {empty ? "New chat" : title}
            </DialogDescription>
          </DialogHeader>

          {empty ? (
            <div className="px-6 pt-2 pb-8 text-center">
              <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
                <MessageSquare className="size-5" />
              </span>
              <p className="mt-4 text-sm font-medium">Nothing to share yet</p>
              <p className="mx-auto mt-1.5 max-w-xs text-[13px] leading-5 text-muted-foreground">
                Ask a question in this chat first. Then you can share a link to
                it, or download it as Markdown, PDF or Word.
              </p>
            </div>
          ) : (
            <>
              <div className="px-6">
                <p className="mb-2.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Who can open the link
                </p>
                <fieldset className="space-y-1.5">
                  <legend className="sr-only">Who can open the link</legend>
                  {OPTIONS.map(({ value, icon: Icon, title: label, hint }) => {
                    const selected = access === value;
                    return (
                      <label
                        key={value}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-xl p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                          selected ? "bg-secondary" : "hover:bg-secondary/60",
                        )}
                      >
                        <input
                          type="radio"
                          name="share-access"
                          value={value}
                          checked={selected}
                          onChange={() => void changeAccess(value)}
                          className="sr-only"
                        />
                        <span
                          className={cn(
                            "flex size-9 shrink-0 items-center justify-center rounded-lg",
                            selected
                              ? "bg-glow/15 text-glow"
                              : "bg-secondary text-muted-foreground",
                          )}
                        >
                          <Icon className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium">
                            {label}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {hint(workspace.name)}
                          </span>
                        </span>
                        {saving === value ? (
                          <Loader2 className="size-4 animate-spin text-muted-foreground" />
                        ) : (
                          selected && <Check className="size-4 text-glow" />
                        )}
                      </label>
                    );
                  })}
                </fieldset>

                {access !== "private" && share && (
                  <div className="mt-3">
                    <div className="flex items-center gap-2 rounded-xl bg-secondary p-1.5 pl-3">
                      <input
                        readOnly
                        value={link}
                        aria-label="Share link"
                        onFocus={(event) => event.currentTarget.select()}
                        className="min-w-0 flex-1 bg-transparent text-[13px] text-muted-foreground outline-none"
                      />
                      <Button
                        size="sm"
                        onClick={() => void copyLink()}
                        className="gap-1.5"
                      >
                        {copied ? (
                          <Check className="size-3.5" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                        {copied ? "Copied" : "Copy link"}
                      </Button>
                    </div>
                    {access === "public" && (
                      <p className="mt-2 text-xs leading-5 text-amber-700 dark:text-amber-400">
                        Anyone with the link can read this chat, including the
                        quotes from your workspace files.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-6 bg-secondary/40 px-6 pt-5 pb-6 sm:rounded-b-lg">
                <p className="mb-2.5 text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  Download
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["Markdown", ".md", FileText, downloadMarkdown, false],
                      [
                        "PDF",
                        ".pdf",
                        FileDown,
                        () => setPrinting(true),
                        printing,
                      ],
                      [
                        "Word",
                        ".docx",
                        FileType2,
                        () => void downloadWord(),
                        wordBusy,
                      ],
                    ] as const
                  ).map(([label, ext, Icon, run, busy]) => (
                    <button
                      key={label}
                      type="button"
                      disabled={busy}
                      onClick={run}
                      className="flex flex-col items-center gap-1.5 rounded-xl bg-secondary px-2 py-3.5 text-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
                    >
                      {busy ? (
                        <Loader2 className="size-[18px] animate-spin text-muted-foreground" />
                      ) : (
                        <Icon className="size-[18px] text-muted-foreground" />
                      )}
                      <span className="font-medium">{label}</span>
                      <span className="text-[11px] text-muted-foreground">
                        {ext}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {printing &&
        createPortal(
          <ChatPrintView
            title={title}
            workspaceName={workspace.name}
            messages={messages}
          />,
          document.body,
        )}
    </>
  );
}

/* Only shown by the print stylesheet (globals.css, .print-root). */
function ChatPrintView({
  title,
  workspaceName,
  messages,
}: {
  title: string;
  workspaceName: string;
  messages: ChatMessage[];
}) {
  return (
    <div className="print-root">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {workspaceName} · Exported {exportDate(new Date())}
      </p>
      {exportEntries(messages).map((entry) => (
        <section key={entry.id} className="mt-6 break-inside-avoid-page">
          <p className="mb-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {entry.role === "user" ? "You" : "Novex"}
            {entry.about ? ` · About ${entry.about}` : ""}
          </p>
          {entry.ungrounded ? (
            <p className="text-sm italic">Not found in the workspace files.</p>
          ) : entry.role === "user" ? (
            <p className="whitespace-pre-wrap text-[15px] font-medium">
              {entry.text}
            </p>
          ) : (
            <div className="text-[14px] leading-relaxed">
              <Markdown content={entry.text} renderCitation={(n) => `[${n}]`} />
            </div>
          )}
          {entry.sources.length > 0 && (
            <>
              <p className="mt-3 text-xs font-semibold">Sources</p>
              <ol className="mt-1 list-decimal pl-5 text-xs text-muted-foreground">
                {entry.sources.map((label) => (
                  <li key={label}>{label}</li>
                ))}
              </ol>
            </>
          )}
        </section>
      ))}
    </div>
  );
}
