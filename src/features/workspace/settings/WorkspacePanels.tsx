"use client";

import { Check, Copy, Loader2, Lock, Trash2, UserMinus } from "lucide-react";
import { useRouter } from "next/navigation";
import { Switch, Tabs } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { EmailChips } from "@/components/EmailChips";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WorkspaceAvatar } from "@/components/WorkspaceAvatar";
import { imageToAvatarDataUrl } from "@/lib/image";
import { isValidSlug, slugify } from "@/lib/slug";
import { cn } from "@/lib/utils";
import {
  createInvites,
  deleteWorkspace,
  isSlugAvailable,
  listInvites,
  listMembers,
  removeMember,
  resendInvite,
  revokeInvite,
  updateWorkspace,
} from "@/services/workspaces";
import type { Workspace, WorkspaceInvite, WorkspaceMember } from "@/types";

/* @info - Admin-only panels. They render inside the settings shell's Tabs, which
   owns the dialog, the navigation and the section titles. */
export function WorkspacePanels({
  workspace,
  open,
  viewerId,
  onUpdated,
  onClose,
}: {
  workspace: Workspace;
  /** true while the settings dialog is open; panels reload their data then */
  open: boolean;
  viewerId: string;
  onClose: () => void;
  /** called after a save so the rail and header show the new name */
  onUpdated?: () => void;
}) {
  const router = useRouter();

  const [name, setName] = useState(workspace.name);
  const [slug, setSlug] = useState(workspace.slug);
  const [saving, setSaving] = useState(false);
  const [slugState, setSlugState] = useState<
    "idle" | "checking" | "free" | "taken"
  >("idle");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [invites, setInvites] = useState<WorkspaceInvite[]>([]);
  const [loadingPeople, setLoadingPeople] = useState(false);
  const [emails, setEmails] = useState<string[]>([]);
  const [inviting, setInviting] = useState(false);
  const [locked, setLocked] = useState(workspace.locked);
  const [savingAccess, setSavingAccess] = useState(false);

  const logoInput = useRef<HTMLInputElement>(null);
  const [logo, setLogo] = useState(workspace.logoUrl);
  const [savingLogo, setSavingLogo] = useState(false);

  const changeLogo = async (file: File | null) => {
    setSavingLogo(true);
    try {
      const logoUrl = file ? await imageToAvatarDataUrl(file) : null;
      await updateWorkspace(workspace.workspaceId, { logoUrl });
      setLogo(logoUrl ?? undefined);
      onUpdated?.();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save the image.",
      );
    } finally {
      setSavingLogo(false);
    }
  };

  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(workspace.name);
    setSlug(workspace.slug);
    setLocked(workspace.locked);
    setLogo(workspace.logoUrl);
    setEmails([]);
    setSlugState("idle");
  }, [open, workspace]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoadingPeople(true);
    (async () => {
      const [nextMembers, nextInvites] = await Promise.all([
        listMembers(workspace.workspaceId),
        listInvites(workspace.workspaceId),
      ]);
      if (!cancelled) {
        setMembers(nextMembers);
        setInvites(nextInvites);
        setLoadingPeople(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, workspace.workspaceId]);

  useEffect(() => {
    if (!slug || slug === workspace.slug) {
      setSlugState("idle");
      return;
    }
    if (!isValidSlug(slug)) {
      setSlugState("idle");
      return;
    }
    setSlugState("checking");
    let cancelled = false;
    const timer = setTimeout(async () => {
      const free = await isSlugAvailable(slug, workspace.workspaceId);
      if (!cancelled) setSlugState(free ? "free" : "taken");
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [slug, workspace.slug, workspace.workspaceId]);

  const saveGeneral = async () => {
    if (!name.trim()) {
      toast.error("The workspace needs a name.");
      return;
    }
    if (!isValidSlug(slug) || slugState === "taken") {
      toast.error("Pick a valid, available link.");
      return;
    }
    setSaving(true);
    try {
      const updated = await updateWorkspace(workspace.workspaceId, {
        name,
        slug,
      });
      toast.success("Workspace updated.");
      onUpdated?.();
      if (updated.slug !== workspace.slug) {
        router.replace(`/w/${updated.slug}`);
      }
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteWorkspace(workspace.workspaceId);
      toast.success(`${workspace.name} deleted.`);
      router.replace("/dashboard");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete.");
      setDeleting(false);
    }
  };

  const handleRemove = async (userId: string) => {
    await removeMember(workspace.workspaceId, userId);
    setMembers((current) =>
      current.filter((member) => member.userId !== userId),
    );
    toast.success("Member removed.");
  };

  const copyLink = async (token: string) => {
    const link = `${window.location.origin}/invite/${token}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedToken(token);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopiedToken(null), 1800);
    } catch {
      toast.error("Could not copy the link.");
    }
  };

  const handleInvite = async () => {
    if (emails.length === 0) return;
    setInviting(true);
    try {
      const created = await createInvites(workspace.workspaceId, emails);
      setInvites((current) => [...current, ...created]);
      setEmails([]);
      toast.success(
        `${created.length} invite${created.length === 1 ? "" : "s"} sent.`,
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not invite.");
    } finally {
      setInviting(false);
    }
  };

  const handleLock = async (next: boolean) => {
    setLocked(next);
    setSavingAccess(true);
    try {
      await updateWorkspace(workspace.workspaceId, { locked: next });
      toast.success(next ? "Workspace locked." : "Workspace unlocked.");
    } catch (error) {
      setLocked(!next);
      toast.error(
        error instanceof Error ? error.message : "Could not update access.",
      );
    } finally {
      setSavingAccess(false);
    }
  };

  return (
    <>
      <Tabs.Content value="general" className="space-y-4 focus:outline-none">
        <div className="flex items-center gap-4">
          <div className="size-16 shrink-0 overflow-hidden rounded-2xl">
            <WorkspaceAvatar name={name || workspace.name} logoUrl={logo} />
          </div>
          <div>
            <input
              ref={logoInput}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              tabIndex={-1}
              aria-label="Choose a workspace image"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void changeLogo(file);
              }}
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={savingLogo}
                onClick={() => logoInput.current?.click()}
              >
                {savingLogo && <Loader2 className="animate-spin" />}
                {logo ? "Change image" : "Upload image"}
              </Button>
              {logo && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={savingLogo}
                  onClick={() => void changeLogo(null)}
                >
                  Remove
                </Button>
              )}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              PNG, JPG, WebP or GIF, up to 5 MB. Without one, a grey placeholder
              with initials is used.
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="settings-name" className="text-[13px]">
            Name
          </Label>
          <Input
            id="settings-name"
            name="settings-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="settings-slug" className="text-[13px]">
            Link
          </Label>
          <div className="flex items-center rounded-lg bg-muted pl-3 text-sm focus-within:ring-2 focus-within:ring-glow/30">
            <span className="shrink-0 select-none whitespace-nowrap text-muted-foreground">
              /w/
            </span>
            <Input
              id="settings-slug"
              name="settings-slug"
              value={slug}
              onChange={(event) => setSlug(slugify(event.target.value))}
              className="border-0 bg-transparent shadow-none focus-visible:ring-0"
            />
            <span className="pr-2">
              {slugState === "checking" && (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
              )}
              {slugState === "free" && (
                <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
              )}
            </span>
          </div>
          <p
            className={cn(
              "text-xs",
              slugState === "taken"
                ? "text-destructive"
                : "text-muted-foreground",
            )}
          >
            {slugState === "taken"
              ? "That link is already taken."
              : "Changing the link breaks any invite link already shared."}
          </p>
        </div>

        <div className="flex justify-end">
          <Button size="sm" onClick={saveGeneral} disabled={saving}>
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save changes
          </Button>
        </div>

        <div className="mt-2 rounded-lg bg-destructive/10 p-4">
          <p className="text-[13px] font-medium">Delete this workspace</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Files, chats and invites are removed for everyone. This cannot be
            undone.
          </p>
          <Button
            variant="destructive"
            size="sm"
            className="mt-3 gap-1.5"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete workspace
          </Button>
        </div>
      </Tabs.Content>

      <Tabs.Content value="members" className="space-y-8 focus:outline-none">
        <section>
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Invite people
          </p>
          <div className="space-y-3">
            <EmailChips emails={emails} onChange={setEmails} />
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={handleInvite}
                disabled={inviting || emails.length === 0}
              >
                {inviting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Send invites
              </Button>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Pending invites
            </p>
            {invites.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nothing pending.</p>
            ) : (
              <div className="space-y-2">
                {invites.map((invite) => (
                  <div
                    key={invite.id}
                    className="flex items-center gap-2 rounded-lg bg-card/60 px-3 py-2"
                  >
                    <span className="min-w-0 flex-1 truncate text-[13px]">
                      {invite.email}
                    </span>
                    <Button
                      variant="ghost"
                      size="xs"
                      className="gap-1"
                      onClick={() => void copyLink(invite.token)}
                    >
                      {copiedToken === invite.token ? (
                        <Check className="size-3.5 text-emerald-700 dark:text-emerald-400" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                      {copiedToken === invite.token ? "Copied" : "Copy link"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={async () => {
                        await resendInvite(invite.id, invite.workspaceId);
                        toast.success(`Invite resent to ${invite.email}.`);
                      }}
                    >
                      Resend
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      className="text-destructive"
                      onClick={async () => {
                        await revokeInvite(invite.id, invite.workspaceId);
                        setInvites((current) =>
                          current.filter((entry) => entry.id !== invite.id),
                        );
                      }}
                    >
                      Revoke
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section>
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Members ({members.length})
          </p>
          <div className="space-y-2">
            {loadingPeople ? (
              <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" />
                Loading members…
              </div>
            ) : (
              members.map((member) => (
                <div
                  key={member.userId}
                  className="flex items-center gap-3 rounded-lg bg-card/60 px-3 py-2"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px]">{member.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {member.email}
                    </p>
                  </div>
                  <Badge
                    variant={member.role === "admin" ? "admin" : "default"}
                  >
                    {member.role === "admin" ? "Admin" : "Member"}
                  </Badge>
                  {member.role !== "admin" && member.userId !== viewerId && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove ${member.name}`}
                      onClick={() => void handleRemove(member.userId)}
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      </Tabs.Content>

      <Tabs.Content value="access" className="space-y-3 focus:outline-none">
        <div className="flex items-start justify-between gap-4 rounded-lg bg-card/60 p-4">
          <div>
            <p className="flex items-center gap-1.5 text-[13px] font-medium">
              <Lock className="h-3.5 w-3.5" />
              Lock workspace
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              No new joins and no new invites. Existing members keep access.
            </p>
          </div>
          <Switch.Root
            checked={locked}
            disabled={savingAccess}
            onCheckedChange={(next) => void handleLock(next)}
            aria-label="Lock workspace"
            className="relative mt-0.5 h-5 w-9 shrink-0 rounded-full bg-muted transition-colors data-[state=checked]:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            <Switch.Thumb className="block h-4 w-4 translate-x-0.5 rounded-full bg-background transition-transform data-[state=checked]:translate-x-[18px]" />
          </Switch.Root>
        </div>
        {locked && (
          <p className="rounded-md border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
            This workspace is locked. New members cannot join until you unlock
            it.
          </p>
        )}
      </Tabs.Content>
      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {workspace.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Every file, chat and invite in this workspace is removed for
              everyone. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
              disabled={deleting}
            >
              {deleting ? "Deleting…" : "Delete workspace"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
