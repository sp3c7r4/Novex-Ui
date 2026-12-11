"use client";

import { AlertTriangle, Loader2, MailOpen, Users } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { acceptInvite, getInvitePreview } from "@/services/workspaces";
import { useAppStore } from "@/store/useAppStore";
import type { InvitePreview } from "@/types";

export function InvitePage() {
  const params = useParams<{ token: string }>();
  const token = params?.token;
  const router = useRouter();
  const user = useAppStore((state) => state.user);

  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      setPreview(await getInvitePreview(token));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "This invite link is not valid.",
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleJoin = async () => {
    if (!token || !user) return;
    setJoining(true);
    try {
      const workspace = await acceptInvite(token, user);
      toast.success(`You joined ${workspace.name}.`);
      router.replace(`/w/${workspace.slug}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not join.");
    } finally {
      setJoining(false);
    }
  };

  const redirectParam = token
    ? `?redirect=${encodeURIComponent(`/invite/${token}`)}`
    : "";

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-border/50 bg-card/60 p-7 text-center">
        {loading ? (
          <div className="flex flex-col items-center gap-3 py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <p className="text-[13px] text-muted-foreground">
              Checking invite…
            </p>
          </div>
        ) : error || !preview ? (
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-destructive/25 bg-destructive/10">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            <h1 className="text-base font-semibold">Invite unavailable</h1>
            <p className="text-[13px] text-muted-foreground">
              {error ?? "This invite link is invalid or has expired."}
            </p>
            <Button asChild variant="outline" size="sm" className="mt-2">
              <Link href="/dashboard">Go to your workspaces</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border/50 bg-muted/40">
                <MailOpen className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <h1 className="text-base font-semibold">
                  Join {preview.workspaceName}
                </h1>
                <p className="mt-1.5 text-[13px] text-muted-foreground">
                  <span className="text-foreground">
                    {preview.invitedByName}
                  </span>{" "}
                  invited you as a member of this workspace.
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-center gap-2">
              <Badge variant="outline">/w/{preview.workspaceSlug}</Badge>
              <Badge variant={preview.locked ? "danger" : "success"}>
                {preview.locked ? "Locked" : "Open"}
              </Badge>
            </div>

            {preview.locked ? (
              <div className="mt-6 rounded-md border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
                This workspace is locked, so new members cannot join right now.
                Ask {preview.invitedByName} to unlock it.
              </div>
            ) : user ? (
              <Button
                onClick={handleJoin}
                disabled={joining}
                className="mt-6 h-10 w-full"
              >
                {joining && <Loader2 className="h-4 w-4 animate-spin" />}
                {joining ? "Joining…" : "Join workspace"}
              </Button>
            ) : (
              <div className="mt-6 space-y-2">
                <Button asChild className="h-10 w-full">
                  <Link href={`/signup${redirectParam}`}>
                    Create an account to join
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-10 w-full">
                  <Link href={`/signin${redirectParam}`}>
                    I already have an account
                  </Link>
                </Button>
                <p className="flex items-center justify-center gap-1.5 pt-1 text-xs text-muted-foreground">
                  <Users className="size-3.5" />
                  You join as a member and keep access until removed.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
