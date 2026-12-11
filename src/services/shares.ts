import type { ShareAccess, SharedChat, ThreadShare } from "@/types";
import { ServiceError } from "./errors";
import { readDb, timestamp, wait, writeDb } from "./mock-db";

/* TODO(backend): GET /threads/:id/share, PUT /threads/:id/share { access },
   GET /share/:token. The server must repeat every check below: only an admin of
   the thread's workspace changes access, "members" links need a signed-in member,
   and a private or unknown token answers 404 so tokens cannot be probed. */

function isAdmin(workspaceId: string, userId: string): boolean {
  return readDb().members.some(
    (m) =>
      m.workspaceId === workspaceId &&
      m.userId === userId &&
      m.role === "admin",
  );
}

/* @info - 128 random bits; a share token is the only key to a public chat. */
function newToken(): string {
  return crypto.randomUUID().replaceAll("-", "");
}

export async function getShare(threadId: string): Promise<ThreadShare | null> {
  await wait(120);
  return readDb().shares?.find((s) => s.threadId === threadId) ?? null;
}

export async function setShareAccess(input: {
  threadId: string;
  workspaceId: string;
  viewerId: string;
  access: ShareAccess;
}): Promise<ThreadShare> {
  await wait(200);
  if (!isAdmin(input.workspaceId, input.viewerId)) {
    throw new ServiceError(
      "forbidden",
      "Only workspace admins can share chats.",
    );
  }
  const db = readDb();
  const thread = db.threads.find(
    (t) => t.id === input.threadId && t.workspaceId === input.workspaceId,
  );
  if (!thread)
    throw new ServiceError("not-found", "This chat no longer exists.");

  db.shares ??= [];
  let share = db.shares.find((s) => s.threadId === input.threadId);
  if (!share) {
    share = {
      threadId: input.threadId,
      workspaceId: input.workspaceId,
      token: newToken(),
      access: input.access,
      updatedAt: timestamp(),
    };
    db.shares.push(share);
  } else {
    share.access = input.access;
    share.updatedAt = timestamp();
  }
  writeDb(db);
  return { ...share };
}

export async function getSharedChat(
  token: string,
  viewerId: string | null,
): Promise<SharedChat> {
  await wait(260);
  const db = readDb();
  const share = db.shares?.find((s) => s.token === token);
  if (!share || share.access === "private") return { status: "not-found" };

  if (share.access === "members") {
    if (!viewerId) return { status: "sign-in" };
    const member = db.members.some(
      (m) => m.workspaceId === share.workspaceId && m.userId === viewerId,
    );
    if (!member) return { status: "forbidden" };
  }

  const thread = db.threads.find((t) => t.id === share.threadId);
  const workspace = db.workspaces.find((w) => w.id === share.workspaceId);
  if (!thread || !workspace) return { status: "not-found" };

  const messages = db.messages
    .filter((m) => m.threadId === thread.id && m.status !== "streaming")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return {
    status: "ok",
    workspaceName: workspace.name,
    thread,
    messages,
    access: share.access,
  };
}
