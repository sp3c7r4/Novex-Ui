import type {
  InvitePreview,
  User,
  Workspace,
  WorkspaceInvite,
  WorkspaceMember,
  WorkspaceRole,
} from "@/types";
import { ServiceError } from "./errors";
import {
  newId,
  readDb,
  resetDb,
  timestamp,
  type WorkspaceRecord,
  wait,
  writeDb,
} from "./mock-db";

/* TODO(backend): swap each body for the API client calls:
   GET /workspaces, POST /workspaces, GET /workspaces/:slug,
   PATCH /workspaces/:id, DELETE /workspaces/:id,
   GET/POST/DELETE /workspaces/:id/members,
   GET/POST /workspaces/:id/invites, POST /invites/:token/accept,
   GET /invites/:token  (public). */

function roleOf(workspaceId: string, viewerId: string): WorkspaceRole | null {
  const member = readDb().members.find(
    (entry) => entry.workspaceId === workspaceId && entry.userId === viewerId,
  );
  return member ? member.role : null;
}

function toWorkspace(
  record: WorkspaceRecord,
  viewerId: string,
): Workspace | null {
  const db = readDb();
  const role = roleOf(record.id, viewerId);
  if (!role) return null;

  return {
    workspaceId: record.id,
    id: record.id,
    name: record.name,
    slug: record.slug,
    locked: record.locked,
    role,
    memberCount: db.members.filter((m) => m.workspaceId === record.id).length,
    fileCount: db.files.filter((f) => f.workspaceId === record.id).length,
    logoUrl: record.logoUrl,
    createdAt: record.createdAt,
  };
}

export async function listWorkspaces(viewerId: string): Promise<Workspace[]> {
  await wait(320);
  const db = readDb();
  return db.workspaces
    .map((record) => toWorkspace(record, viewerId))
    .filter((workspace): workspace is Workspace => workspace !== null);
}

export async function getWorkspaceBySlug(
  slug: string,
  viewerId: string,
): Promise<Workspace> {
  await wait(280);
  const record = readDb().workspaces.find((entry) => entry.slug === slug);
  if (!record) {
    throw new ServiceError("not-found", "This workspace does not exist.");
  }
  const workspace = toWorkspace(record, viewerId);
  if (!workspace) {
    throw new ServiceError(
      record.locked ? "locked" : "forbidden",
      record.locked
        ? "This workspace is locked. Ask an admin for access."
        : "You do not have access to this workspace.",
    );
  }
  return workspace;
}

export async function isSlugAvailable(
  slug: string,
  excludeWorkspaceId?: string,
): Promise<boolean> {
  await wait(220);
  return !readDb().workspaces.some(
    (entry) => entry.slug === slug && entry.id !== excludeWorkspaceId,
  );
}

export async function createWorkspace(
  input: { name: string; slug: string; inviteEmails: string[] },
  owner: User,
): Promise<Workspace> {
  await wait(650);
  const db = readDb();

  if (db.workspaces.some((entry) => entry.slug === input.slug)) {
    throw new ServiceError("invalid", "That link is already taken.");
  }

  const record: WorkspaceRecord = {
    id: newId("ws"),
    name: input.name.trim(),
    slug: input.slug,
    ownerId: owner.id,
    locked: false,
    createdAt: timestamp(),
  };

  db.workspaces.push(record);
  db.members.push({
    workspaceId: record.id,
    userId: owner.id,
    name: `${owner.firstName} ${owner.lastName}`.trim(),
    email: owner.email,
    role: "admin",
    joinedAt: record.createdAt,
  });
  for (const email of input.inviteEmails) {
    db.invites.push({
      workspaceId: record.id,
      id: newId("inv"),
      token: newId("tok"),
      email: email.toLowerCase(),
      status: "pending",
      createdAt: record.createdAt,
    });
  }
  writeDb(db);

  const workspace = toWorkspace(record, owner.id);
  if (!workspace)
    throw new ServiceError("forbidden", "Workspace was not created.");
  return workspace;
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
  await wait(420);
  const db = readDb();
  const record = db.workspaces.find((entry) => entry.id === workspaceId);
  if (!record) throw new ServiceError("not-found", "Workspace not found.");

  if (
    patch.slug &&
    db.workspaces.some((e) => e.slug === patch.slug && e.id !== record.id)
  ) {
    throw new ServiceError("invalid", "That link is already taken.");
  }

  if (patch.name !== undefined) record.name = patch.name.trim();
  if (patch.slug !== undefined) record.slug = patch.slug;
  if (patch.locked !== undefined) record.locked = patch.locked;
  if (patch.logoUrl !== undefined) record.logoUrl = patch.logoUrl ?? undefined;
  writeDb(db);

  const workspace = toWorkspace(record, record.ownerId);
  if (!workspace) throw new ServiceError("forbidden", "Not allowed.");
  return workspace;
}

export async function deleteWorkspace(workspaceId: string): Promise<void> {
  await wait(500);
  const db = readDb();
  db.workspaces = db.workspaces.filter((entry) => entry.id !== workspaceId);
  db.members = db.members.filter((entry) => entry.workspaceId !== workspaceId);
  db.invites = db.invites.filter((entry) => entry.workspaceId !== workspaceId);
  db.files = db.files.filter((entry) => entry.workspaceId !== workspaceId);
  db.threads = db.threads.filter((entry) => entry.workspaceId !== workspaceId);
  db.messages = db.messages.filter(
    (entry) => entry.workspaceId !== workspaceId,
  );
  writeDb(db);
}

export async function listMembers(
  workspaceId: string,
): Promise<WorkspaceMember[]> {
  await wait(260);
  return readDb().members.filter((entry) => entry.workspaceId === workspaceId);
}

export async function removeMember(
  workspaceId: string,
  userId: string,
): Promise<void> {
  await wait(320);
  const db = readDb();
  db.members = db.members.filter(
    (entry) => !(entry.workspaceId === workspaceId && entry.userId === userId),
  );
  writeDb(db);
}

export async function listInvites(
  workspaceId: string,
): Promise<WorkspaceInvite[]> {
  await wait(240);
  return readDb().invites.filter(
    (entry) => entry.workspaceId === workspaceId && entry.status === "pending",
  );
}

export async function createInvites(
  workspaceId: string,
  emails: string[],
): Promise<WorkspaceInvite[]> {
  await wait(400);
  const db = readDb();
  const created: WorkspaceInvite[] = emails.map((email) => ({
    workspaceId,
    id: newId("inv"),
    token: newId("tok"),
    email: email.toLowerCase(),
    status: "pending",
    createdAt: timestamp(),
  }));
  db.invites.push(...created);
  writeDb(db);
  return created;
}

export async function resendInvite(inviteId: string): Promise<void> {
  await wait(320);
  const db = readDb();
  const invite = db.invites.find((entry) => entry.id === inviteId);
  if (!invite) throw new ServiceError("not-found", "Invite not found.");
  invite.createdAt = timestamp();
  writeDb(db);
}

export async function revokeInvite(inviteId: string): Promise<void> {
  await wait(300);
  const db = readDb();
  db.invites = db.invites.filter((entry) => entry.id !== inviteId);
  writeDb(db);
}

export async function getInvitePreview(token: string): Promise<InvitePreview> {
  await wait(320);
  const db = readDb();
  const invite = db.invites.find((entry) => entry.token === token);
  const workspace = invite
    ? db.workspaces.find((entry) => entry.id === invite.workspaceId)
    : undefined;

  if (!invite || !workspace) {
    throw new ServiceError(
      "expired",
      "This invite link is invalid or has expired.",
    );
  }

  const owner = db.members.find(
    (entry) => entry.workspaceId === workspace.id && entry.role === "admin",
  );

  return {
    workspaceId: workspace.id,
    workspaceName: workspace.name,
    workspaceSlug: workspace.slug,
    invitedByName: owner?.name ?? "A workspace admin",
    email: invite.email,
    token: invite.token,
    locked: workspace.locked,
    state: "valid",
  };
}

/* TODO(backend): GET /me/invites. Pending invites addressed to this email. */
export async function listMyInvites(email: string): Promise<InvitePreview[]> {
  await wait(240);
  const db = readDb();
  const mine = email.trim().toLowerCase();
  return db.invites
    .filter(
      (invite) =>
        invite.status === "pending" && invite.email.toLowerCase() === mine,
    )
    .flatMap((invite) => {
      const workspace = db.workspaces.find(
        (entry) => entry.id === invite.workspaceId,
      );
      if (!workspace) return [];
      const admin = db.members.find(
        (entry) => entry.workspaceId === workspace.id && entry.role === "admin",
      );
      return [
        {
          workspaceId: workspace.id,
          workspaceName: workspace.name,
          workspaceSlug: workspace.slug,
          invitedByName: admin?.name ?? "A workspace admin",
          email: invite.email,
          token: invite.token,
          locked: workspace.locked,
          state: "valid" as const,
        },
      ];
    });
}

export async function acceptInvite(
  token: string,
  user: User,
): Promise<Workspace> {
  await wait(520);
  const db = readDb();
  const invite = db.invites.find((entry) => entry.token === token);
  const record = invite
    ? db.workspaces.find((entry) => entry.id === invite.workspaceId)
    : undefined;

  if (!invite || !record) {
    throw new ServiceError(
      "expired",
      "This invite link is invalid or has expired.",
    );
  }
  if (record.locked) {
    throw new ServiceError(
      "locked",
      "This workspace is locked. Ask an admin for access.",
    );
  }

  const alreadyMember = db.members.some(
    (entry) => entry.workspaceId === record.id && entry.userId === user.id,
  );
  if (!alreadyMember) {
    db.members.push({
      workspaceId: record.id,
      userId: user.id,
      name: `${user.firstName} ${user.lastName}`.trim(),
      email: user.email,
      role: "member",
      joinedAt: timestamp(),
    });
    invite.status = "accepted";
    writeDb(db);
  }

  const workspace = toWorkspace(record, user.id);
  if (!workspace)
    throw new ServiceError("forbidden", "Could not join this workspace.");
  return workspace;
}

/* @info - dev helper so the mock data can be reset from the browser console */
export { resetDb };
