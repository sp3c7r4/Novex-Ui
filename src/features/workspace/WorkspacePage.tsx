"use client";

import { Ban, FileQuestion, Lock } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useWorkspaces } from "@/hooks/useWorkspaces";
import { useAppStore } from "@/store/useAppStore";
import { WorkspaceRail } from "./WorkspaceRail";
import {
  WorkspaceContentSkeleton,
  WorkspaceShellSkeleton,
} from "./WorkspaceSkeleton";
import { WorkspaceView } from "./WorkspaceView";

function BlockerState(props: BlockerProps & { rail: React.ReactNode }) {
  const { rail, ...rest } = props;
  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      {rail}
      <BlockerBody {...rest} />
    </div>
  );
}

interface BlockerProps {
  icon: React.ReactNode;
  title: string;
  message: string;
  action?: React.ReactNode;
}

function BlockerBody({
  icon,
  title,
  message,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  message: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border/50 bg-card text-muted-foreground">
        {icon}
      </div>
      <div>
        <h1 className="text-base font-semibold">{title}</h1>
        <p className="mt-1 max-w-sm text-[13px] text-muted-foreground">
          {message}
        </p>
      </div>
      {action ?? (
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard">Back to your workspaces</Link>
        </Button>
      )}
    </div>
  );
}

export function WorkspacePage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const user = useAppStore((state) => state.user);
  const setLastWorkspace = useAppStore((state) => state.setLastWorkspace);

  const {
    workspace,
    state,
    message,
    reload: reloadWorkspace,
  } = useWorkspace(slug, user?.id);
  const {
    workspaces,
    loading: railLoading,
    reload: reloadRail,
  } = useWorkspaces(user?.id, slug);
  // Remember the workspace only once it actually opened for this user.
  useEffect(() => {
    if (user && workspace) setLastWorkspace(user.id, workspace.slug);
  }, [user, workspace, setLastWorkspace]);

  if (!user) return <WorkspaceShellSkeleton />;

  /* @info - The rail stays mounted for every state below, so moving between
     workspaces never blanks the whole screen. */
  const rail = (
    <WorkspaceRail
      workspaces={workspaces}
      loading={railLoading}
      activeSlug={slug ?? null}
      className="hidden lg:flex"
    />
  );

  if (state === "loading") {
    return (
      <div className="flex h-dvh overflow-hidden bg-background">
        {rail}
        <WorkspaceContentSkeleton />
      </div>
    );
  }

  if (!workspace) {
    if (state === "not-found") {
      return (
        <BlockerState
          rail={rail}
          icon={<FileQuestion className="h-5 w-5" />}
          title="Workspace not found"
          message="This workspace does not exist, or the link was changed by an admin."
        />
      );
    }
    if (state === "locked") {
      return (
        <BlockerState
          rail={rail}
          icon={<Lock className="h-5 w-5" />}
          title="Workspace locked"
          message={
            message ?? "This workspace is locked. Ask an admin for access."
          }
        />
      );
    }
    if (state === "forbidden") {
      return (
        <BlockerState
          rail={rail}
          icon={<Ban className="h-5 w-5" />}
          title="You do not have access"
          message="You are not a member of this workspace. Ask an admin for an invite."
        />
      );
    }
    return (
      <BlockerState
        rail={rail}
        icon={<FileQuestion className="h-5 w-5" />}
        title="Something went wrong"
        message={message ?? "Could not load this workspace."}
      />
    );
  }

  return (
    <WorkspaceView
      key={workspace.workspaceId}
      workspace={workspace}
      user={user}
      rail={rail}
      workspaces={workspaces}
      railLoading={railLoading}
      onWorkspaceUpdated={() => {
        void reloadWorkspace();
        void reloadRail();
      }}
    />
  );
}
