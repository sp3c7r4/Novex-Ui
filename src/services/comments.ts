import type { WorkspaceComment } from "@/types";
import { ServiceError } from "./errors";
import { newId, readDb, timestamp, wait, writeDb } from "./mock-db";

/* TODO(backend): GET /workspaces/:id/comments, POST /workspaces/:id/comments
   { body }, DELETE /comments/:id. The server must repeat every check below:
   only members read or post, and only the author or a workspace admin deletes. */

export const MAX_COMMENT_LENGTH = 2000;

function membership(workspaceId: string, userId: string) {
  return readDb().members.find(
    (m) => m.workspaceId === workspaceId && m.userId === userId,
  );
}

function requireMember(workspaceId: string, userId: string) {
  const member = membership(workspaceId, userId);
  if (!member) {
    throw new ServiceError(
      "forbidden",
      "Only members of this workspace can see its comments.",
    );
  }
  return member;
}

/* Oldest first, like a conversation. */
export async function listComments(
  workspaceId: string,
  viewerId: string,
): Promise<WorkspaceComment[]> {
  await wait(180);
  requireMember(workspaceId, viewerId);
  return (readDb().comments ?? [])
    .filter((c) => c.workspaceId === workspaceId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((c) => ({ ...c }));
}

export async function addComment(input: {
  workspaceId: string;
  viewerId: string;
  body: string;
  /** the comment being answered, at any depth */
  replyTo?: string;
  /** user ids picked from the @ list */
  mentions?: string[];
}): Promise<WorkspaceComment> {
  await wait(200);
  const member = requireMember(input.workspaceId, input.viewerId);
  const body = input.body.trim();
  if (!body) throw new ServiceError("invalid", "Write something first.");
  if (body.length > MAX_COMMENT_LENGTH) {
    throw new ServiceError(
      "invalid",
      `Keep it under ${MAX_COMMENT_LENGTH} characters.`,
    );
  }
  const db = readDb();
  let parentId: string | undefined;
  if (input.replyTo) {
    const target = db.comments?.find(
      (c) => c.id === input.replyTo && c.workspaceId === input.workspaceId,
    );
    if (!target)
      throw new ServiceError("not-found", "That comment is no longer here.");
    parentId = target.id;
  }
  /* Keep only members of this workspace whose "@Name" is still in the text,
     so a tag deleted while typing, or a made-up id, never sticks. */
  const mentions = db.members
    .filter(
      (m) =>
        m.workspaceId === input.workspaceId &&
        input.mentions?.includes(m.userId) &&
        body.includes(`@${m.name}`),
    )
    .map((m) => ({ userId: m.userId, name: m.name }));
  const comment: WorkspaceComment = {
    workspaceId: input.workspaceId,
    id: newId("comment"),
    authorId: input.viewerId,
    authorName: member.name,
    body,
    createdAt: timestamp(),
    ...(parentId && { parentId }),
    ...(mentions.length > 0 && { mentions }),
  };
  db.comments ??= [];
  db.comments.push(comment);
  writeDb(db);
  return { ...comment };
}

export async function deleteComment(input: {
  commentId: string;
  viewerId: string;
}): Promise<void> {
  await wait(160);
  const db = readDb();
  const comment = db.comments?.find((c) => c.id === input.commentId);
  if (!comment)
    throw new ServiceError("not-found", "This comment is already gone.");
  const member = membership(comment.workspaceId, input.viewerId);
  const allowed =
    comment.authorId === input.viewerId || member?.role === "admin";
  if (!member || !allowed) {
    throw new ServiceError(
      "forbidden",
      "Only the author or an admin can delete this comment.",
    );
  }
  /* A comment with replies keeps its place so the thread below still reads;
     a comment without replies is removed outright. */
  const hasReplies = db.comments?.some((c) => c.parentId === comment.id);
  if (hasReplies) {
    comment.body = "";
    comment.deletedAt = timestamp();
  } else {
    db.comments = db.comments?.filter((c) => c.id !== input.commentId);
  }
  writeDb(db);
}
