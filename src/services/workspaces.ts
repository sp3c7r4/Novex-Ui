import { api } from "@/lib/api-client";
import type {
  InvitePreview,
  User,
  Workspace,
  WorkspaceInvite,
  WorkspaceMember,
} from "@/types";

/* @info - Thin wrappers over the API (backend/src/modules/workspace and
   invite). The server decides every access rule; these only shape calls.
   viewer/user arguments are kept for the existing callers: the server knows
   who is calling from the session. */

export async function listWorkspaces(_viewerId: string): Promise<Workspace[]> {
  return (await api.get<{ workspaces: Workspace[] }>("/workspaces")).workspaces;
}

export async function getWorkspaceBySlug(
  slug: string,
  _viewerId: string,
): Promise<Workspace> {
  return (
    await api.get<{ workspace: Workspace }>(
      `/workspaces/by-slug/${encodeURIComponent(slug)}`,
    )
  ).workspace;
}

export async function isSlugAvailable(
  slug: string,
  excludeWorkspaceId?: string,
): Promise<boolean> {
  const query = new URLSearchParams({ slug });
  if (excludeWorkspaceId) query.set("exclude", excludeWorkspaceId);
  return (
    await api.get<{ available: boolean }>(`/workspaces/slug-available?${query}`)
  ).available;
}

export async function createWorkspace(
  input: { name: string; slug: string; inviteEmails: string[] },
  _owner: User,
): Promise<Workspace> {
  return (await api.post<{ workspace: Workspace }>("/workspaces", input))
    .workspace;
}

export async function updateWorkspace(
  workspaceId: string,
  patch: {
    name?: string;
    slug?: string;
    locked?: boolean;
    /** a data URL sets the logo, null removes it */
    logoUrl?: string | null;
  },
): Promise<Workspace> {
  return (
    await api.patch<{ workspace: Workspace }>(
      `/workspaces/${workspaceId}`,
      patch,
    )
  ).workspace;
}

export async function deleteWorkspace(workspaceId: string): Promise<void> {
  await api.delete(`/workspaces/${workspaceId}`);
}

export async function listMembers(
  workspaceId: string,
): Promise<WorkspaceMember[]> {
  return (
    await api.get<{ members: WorkspaceMember[] }>(
      `/workspaces/${workspaceId}/members`,
    )
  ).members;
}

export async function removeMember(
  workspaceId: string,
  userId: string,
): Promise<void> {
  await api.delete(`/workspaces/${workspaceId}/members/${userId}`);
}

export async function listInvites(
  workspaceId: string,
): Promise<WorkspaceInvite[]> {
  return (
    await api.get<{ invites: WorkspaceInvite[] }>(
      `/workspaces/${workspaceId}/invites`,
    )
  ).invites;
}

export async function createInvites(
  workspaceId: string,
  emails: string[],
): Promise<WorkspaceInvite[]> {
  return (
    await api.post<{ invites: WorkspaceInvite[] }>(
      `/workspaces/${workspaceId}/invites`,
      { emails },
    )
  ).invites;
}

/* Invites are addressed under their workspace, so the admin check runs on
   the server's membership lookup for that workspace. */
export async function resendInvite(
  inviteId: string,
  workspaceId: string,
): Promise<void> {
  await api.post(`/workspaces/${workspaceId}/invites/${inviteId}/resend`);
}

export async function revokeInvite(
  inviteId: string,
  workspaceId: string,
): Promise<void> {
  await api.delete(`/workspaces/${workspaceId}/invites/${inviteId}`);
}

export async function getInvitePreview(token: string): Promise<InvitePreview> {
  return (
    await api.get<{ invite: InvitePreview }>(
      `/invites/${encodeURIComponent(token)}`,
    )
  ).invite;
}

export async function listMyInvites(_email: string): Promise<InvitePreview[]> {
  return (await api.get<{ invites: InvitePreview[] }>("/invites/mine")).invites;
}

export async function acceptInvite(
  token: string,
  _user: User,
): Promise<Workspace> {
  return (
    await api.post<{ workspace: Workspace }>(
      `/invites/${encodeURIComponent(token)}/accept`,
    )
  ).workspace;
}
