"use client";

import {
  Loader2,
  LogOut,
  MailOpen,
  Monitor,
  Moon,
  Plus,
  Settings2,
  Sun,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useTheme } from "@/components/ThemeProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { WorkspaceAvatar } from "@/components/WorkspaceAvatar";
import { cn } from "@/lib/utils";
import { revokeSession } from "@/services/account";
import { signOut } from "@/services/auth";
import { acceptInvite, listMyInvites } from "@/services/workspaces";
import { useAppStore } from "@/store/useAppStore";
import type { InvitePreview, User, Workspace } from "@/types";
import { CreateWorkspaceModal } from "./CreateWorkspaceModal";
import { SettingsModal } from "./settings/SettingsModal";

const THEMES = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
] as const;

/* Plain buttons, not menu items, so picking a theme leaves the menu open and you
   see the page change underneath. */
function ThemeSwitch() {
  const { preference, setPreference } = useTheme();
  return (
    <div className="px-1 py-1">
      <p className="px-1.5 pb-2 text-xs text-muted-foreground">Theme</p>
      <div className="grid grid-cols-3 gap-1 rounded-lg bg-background/60 p-1">
        {THEMES.map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={preference === value}
            onClick={() => setPreference(value)}
            className={cn(
              "flex flex-col items-center gap-1 rounded-md py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              preference === value
                ? "bg-card text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4 stroke-[1.5]" />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function InvitesDialog({
  user,
  open,
  onOpenChange,
  onCount,
}: {
  user: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCount: (count: number) => void;
}) {
  const router = useRouter();
  const [invites, setInvites] = useState<InvitePreview[] | null>(null);
  const [joining, setJoining] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setInvites(null);
    listMyInvites(user.email).then((list) => {
      if (cancelled) return;
      setInvites(list);
      onCount(list.length);
    });
    return () => {
      cancelled = true;
    };
  }, [open, user.email, onCount]);

  const join = async (invite: InvitePreview) => {
    setJoining(invite.token);
    try {
      const workspace = await acceptInvite(invite.token, user);
      toast.success(`You joined ${workspace.name}.`);
      onOpenChange(false);
      router.push(`/w/${workspace.slug}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not join.");
    } finally {
      setJoining(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="text-base">Pending invites</DialogTitle>
          <DialogDescription className="text-[13px]">
            Workspaces that invited {user.email}.
          </DialogDescription>
        </DialogHeader>
        {invites === null ? (
          <div className="flex justify-center py-6">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : invites.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-muted-foreground">
            No pending invites.
          </p>
        ) : (
          <ul className="space-y-2">
            {invites.map((invite) => (
              <li
                key={invite.token}
                className="flex items-center gap-3 rounded-lg bg-card/60 p-3"
              >
                <div className="size-9 shrink-0 overflow-hidden rounded-full">
                  <WorkspaceAvatar name={invite.workspaceName} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {invite.workspaceName}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    Invited by {invite.invitedByName}
                    {invite.locked ? ", currently locked" : ""}
                  </p>
                </div>
                <Button
                  size="sm"
                  disabled={joining !== null || invite.locked}
                  onClick={() => void join(invite)}
                >
                  {joining === invite.token ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    "Join"
                  )}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}

function UserMenu({ user, horizontal }: { user: User; horizontal: boolean }) {
  const router = useRouter();
  const clearSession = useAppStore((state) => state.signOut);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [invitesOpen, setInvitesOpen] = useState(false);
  const [inviteCount, setInviteCount] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Count once on mount so the menu can hint that something is waiting.
  useEffect(() => {
    // shortcut: checked once at mount; a hidden (display:none) rail skips the fetch.
    if (!triggerRef.current?.offsetParent) return;
    let cancelled = false;
    listMyInvites(user.email).then((list) => {
      if (!cancelled) setInviteCount(list.length);
    });
    return () => {
      cancelled = true;
    };
  }, [user.email]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const id = useAppStore.getState().sessionId;
      if (id) await revokeSession(id);
      await signOut();
    } finally {
      clearSession();
      router.replace("/signin");
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            ref={triggerRef}
            type="button"
            aria-label="Account menu"
            className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-medium transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {user.firstName.charAt(0).toUpperCase()}
            {inviteCount > 0 && (
              <span
                role="img"
                aria-label={`${inviteCount} pending invites`}
                className="absolute right-0 top-0 size-3 rounded-full border-2 border-background bg-glow"
              />
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side={horizontal ? "bottom" : "right"}
          align={horizontal ? "end" : "end"}
          className="w-56"
        >
          <DropdownMenuLabel className="font-normal">
            <p className="truncate text-sm font-medium">
              {user.firstName} {user.lastName}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {user.email}
            </p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setSettingsOpen(true)}>
            <Settings2 className="size-[18px]" />
            Settings
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setInvitesOpen(true)}>
            <MailOpen className="size-[18px]" />
            Pending invites
            {inviteCount > 0 && (
              <Badge variant="admin" className="ml-auto">
                {inviteCount}
              </Badge>
            )}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <ThemeSwitch />
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={signingOut}
            onSelect={() => void handleSignOut()}
          >
            <LogOut className="size-[18px]" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <SettingsModal
        workspace={null}
        user={user}
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
      />
      <InvitesDialog
        user={user}
        open={invitesOpen}
        onOpenChange={setInvitesOpen}
        onCount={setInviteCount}
      />
    </>
  );
}

/* @info - One component, two layouts: a 64px vertical rail on desktop, a horizontal
   row inside the mobile drawer. Navigation is plain links to /w/[slug]; the
   server-side role and lock checks still happen when the page loads. */
export function WorkspaceRail({
  workspaces,
  loading,
  activeSlug,
  orientation = "vertical",
  onNavigate,
  className,
}: {
  workspaces: Workspace[];
  loading: boolean;
  activeSlug: string | null;
  orientation?: "vertical" | "horizontal";
  onNavigate?: () => void;
  className?: string;
}) {
  const user = useAppStore((state) => state.user);
  const [createOpen, setCreateOpen] = useState(false);
  const horizontal = orientation === "horizontal";

  if (!user) return null;

  return (
    <TooltipProvider delayDuration={150}>
      <nav
        aria-label="Workspaces"
        className={cn(
          horizontal
            ? "flex items-center gap-2 px-3 py-2.5"
            : "flex h-full w-16 shrink-0 flex-col items-center gap-2 bg-card py-3",
          className,
        )}
      >
        {!horizontal && (
          <Link
            href="/dashboard"
            aria-label="Novex home"
            className="mb-1 flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {/* @info - The brand file is white; a mask paints it in the theme's ink. */}
            <span
              aria-hidden="true"
              className="h-[18px] w-4 bg-foreground"
              style={{
                mask: "url(/brand/novex-mark.svg) center / contain no-repeat",
              }}
            />
          </Link>
        )}
        <ul
          className={cn(
            "flex gap-2",
            horizontal
              ? "no-scrollbar min-w-0 flex-1 items-center overflow-x-auto"
              : "min-h-0 w-full flex-1 flex-col items-center overflow-y-auto py-1",
          )}
        >
          {loading && workspaces.length === 0
            ? [0, 1, 2].map((key) => (
                <li key={key} className="shrink-0">
                  <Skeleton className="size-10 rounded-xl" />
                </li>
              ))
            : workspaces.map((workspace) => {
                const active = workspace.slug === activeSlug;
                return (
                  <li
                    key={workspace.workspaceId}
                    className="relative flex w-full shrink-0 justify-center"
                    style={horizontal ? { width: "auto" } : undefined}
                  >
                    {active && !horizontal && (
                      <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-foreground" />
                    )}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Link
                          href={`/w/${workspace.slug}`}
                          onClick={onNavigate}
                          aria-label={workspace.name}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "block size-10 shrink-0 overflow-hidden text-xs transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            active
                              ? "rounded-xl"
                              : "rounded-xl opacity-75 hover:opacity-100",
                          )}
                        >
                          <WorkspaceAvatar
                            name={workspace.name}
                            logoUrl={workspace.logoUrl}
                          />
                        </Link>
                      </TooltipTrigger>
                      {!horizontal && (
                        <TooltipContent side="right">
                          <p className="font-medium">{workspace.name}</p>
                          <p className="text-muted-foreground">
                            {workspace.role === "admin" ? "Admin" : "Member"}
                          </p>
                        </TooltipContent>
                      )}
                    </Tooltip>
                  </li>
                );
              })}

          <li className="flex shrink-0 justify-center">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  aria-label="Create workspace"
                  className="flex size-10 items-center justify-center rounded-xl bg-secondary/60 text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Plus className="size-4" />
                </button>
              </TooltipTrigger>
              {!horizontal && (
                <TooltipContent side="right">Create workspace</TooltipContent>
              )}
            </Tooltip>
          </li>
        </ul>

        <UserMenu user={user} horizontal={horizontal} />
      </nav>

      <CreateWorkspaceModal open={createOpen} onOpenChange={setCreateOpen} />
    </TooltipProvider>
  );
}
