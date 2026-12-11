"use client";

import { Folder, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { CreateWorkspaceModal } from "@/features/workspace/CreateWorkspaceModal";
import { WorkspaceRail } from "@/features/workspace/WorkspaceRail";
import { WorkspaceShellSkeleton } from "@/features/workspace/WorkspaceSkeleton";
import { useWorkspaces } from "@/hooks/useWorkspaces";
import { pickWorkspaceSlug } from "@/lib/workspace-entry";
import { useAppStore } from "@/store/useAppStore";

/* @info - /dashboard is no longer a page of cards. It is the entry point after
   sign-in: it sends the user to their last-opened workspace (or the first one
   they belong to), and only renders when there is nothing to open. */
export function WorkspaceEntry() {
  const router = useRouter();
  const user = useAppStore((state) => state.user);
  const lastSlug = useAppStore((state) =>
    user ? state.lastWorkspace[user.id] : undefined,
  );
  const { workspaces, loading, error, reload } = useWorkspaces(user?.id);
  const [createOpen, setCreateOpen] = useState(false);

  const targetSlug = pickWorkspaceSlug(workspaces, lastSlug);

  useEffect(() => {
    if (!loading && !error && targetSlug) router.replace(`/w/${targetSlug}`);
  }, [loading, error, targetSlug, router]);

  if (loading || targetSlug) return <WorkspaceShellSkeleton />;

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <WorkspaceRail workspaces={[]} loading={false} activeSlug={null} />
      <main className="flex min-w-0 flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
        {error ? (
          <>
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
            <Button variant="outline" size="sm" onClick={() => void reload()}>
              Try again
            </Button>
          </>
        ) : (
          <>
            <div className="flex size-14 items-center justify-center rounded-2xl border border-border/50 bg-card">
              <Folder className="size-6 text-muted-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                Create your first workspace
              </h1>
              <p className="mx-auto mt-2 max-w-sm text-[13px] text-muted-foreground">
                A workspace is where your files live and where the assistant
                answers from them. You can invite people after you name it.
              </p>
            </div>
            <Button className="gap-1.5" onClick={() => setCreateOpen(true)}>
              <Plus className="size-4" />
              Create workspace
            </Button>
          </>
        )}
      </main>
      <CreateWorkspaceModal open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
