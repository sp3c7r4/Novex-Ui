"use client";

import { Globe, Link2Off, Lock, Users } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Markdown } from "@/components/Markdown";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { exportDate, exportEntries } from "@/lib/chat-export";
import { getSharedChat } from "@/services/shares";
import { useAppStore } from "@/store/useAppStore";
import type { SharedChat } from "@/types";

function Mark() {
  return (
    <Link
      href="/"
      aria-label="Novex home"
      className="flex size-9 items-center justify-center rounded-xl bg-secondary"
    >
      {/* The brand file is white; a mask paints it in the theme's ink. */}
      <span
        aria-hidden="true"
        className="h-4 w-3.5 bg-foreground"
        style={{
          mask: "url(/brand/novex-mark.svg) center / contain no-repeat",
        }}
      />
    </Link>
  );
}

function Notice({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: typeof Lock;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mx-auto mt-24 max-w-sm text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
        <Icon className="size-5" />
      </span>
      <h1 className="mt-5 text-lg font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/* @info - Read-only: no composer, no feedback, and citations are plain numbers with
   a Sources list, because the reader may not be able to open the workspace files. */
export function SharedChatPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token;
  const user = useAppStore((state) => state.user);
  const [result, setResult] = useState<SharedChat | null>(null);

  useEffect(() => {
    if (!token) return;
    let live = true;
    setResult(null);
    void getSharedChat(token, user?.id ?? null).then((found) => {
      if (live) setResult(found);
    });
    return () => {
      live = false;
    };
  }, [token, user?.id]);

  const signInHref = `/signin?redirect=${encodeURIComponent(`/share/${token ?? ""}`)}`;

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
        <Mark />
        {!user && (
          <Button asChild variant="secondary" size="sm">
            <Link href={signInHref}>Sign in</Link>
          </Button>
        )}
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-24">
        {!result ? (
          <div className="mt-10 space-y-4" aria-busy="true">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="mt-10 ml-auto h-10 w-1/2 rounded-3xl" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : result.status === "not-found" ? (
          <Notice
            icon={Link2Off}
            title="This link is off"
            body="The chat was made private, deleted, or the link is wrong. Ask the person who sent it for a new one."
          />
        ) : result.status === "sign-in" ? (
          <Notice
            icon={Users}
            title="Sign in to read this chat"
            body="It is shared with the members of its workspace."
            action={
              <Button asChild>
                <Link href={signInHref}>Sign in</Link>
              </Button>
            }
          />
        ) : result.status === "forbidden" ? (
          <Notice
            icon={Lock}
            title="Members only"
            body="This chat is shared with the members of its workspace, and this account is not one of them."
          />
        ) : (
          <article className="mt-8">
            <p className="text-sm text-muted-foreground">
              {result.workspaceName}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              {result.thread.title}
            </h1>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              {result.access === "public" ? (
                <Globe className="size-3.5" />
              ) : (
                <Users className="size-3.5" />
              )}
              {result.access === "public"
                ? "Shared publicly"
                : "Shared with members"}{" "}
              · {exportDate(new Date(result.thread.updatedAt))}
            </p>

            <div className="mt-10 space-y-8">
              {exportEntries(result.messages).map((entry) =>
                entry.role === "user" ? (
                  <div
                    key={entry.id}
                    className="flex flex-col items-end gap-1.5"
                  >
                    {entry.about && (
                      <span className="text-xs text-muted-foreground">
                        About {entry.about}
                      </span>
                    )}
                    <p className="max-w-[85%] whitespace-pre-wrap rounded-3xl bg-muted px-4 py-2.5 text-[15px] leading-6">
                      {entry.text}
                    </p>
                  </div>
                ) : (
                  <div key={entry.id} className="space-y-4">
                    {entry.ungrounded ? (
                      <p className="text-sm text-muted-foreground italic">
                        Not found in the workspace files.
                      </p>
                    ) : (
                      <div className="break-words text-[15px] leading-[1.6]">
                        <Markdown
                          content={entry.text}
                          renderCitation={(n) => `[${n}]`}
                        />
                      </div>
                    )}
                    {entry.sources.length > 0 && (
                      <div className="rounded-xl bg-secondary/60 px-4 py-3">
                        <p className="text-xs font-medium">Sources</p>
                        <ol className="mt-1.5 list-decimal space-y-0.5 pl-4 text-xs text-muted-foreground">
                          {entry.sources.map((label) => (
                            <li key={label}>{label}</li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                ),
              )}
            </div>

            <footer className="mt-16 flex flex-col items-start gap-4 rounded-2xl bg-secondary/50 p-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Answers come only from the files in {result.workspaceName}.
              </p>
              <Button asChild size="sm">
                <Link href="/signup">Start your own workspace</Link>
              </Button>
            </footer>
          </article>
        )}
      </main>
    </div>
  );
}
