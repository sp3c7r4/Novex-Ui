import { api } from "@/lib/api-client";
import type { WorkspaceComment } from "@/types";

/* @info - Workspace comments live on the server (backend/src/modules/
   comment), which enforces who may read, post and delete, and keeps only
   real @mentions. */

export const MAX_COMMENT_LENGTH = 2000;

/* Oldest first, like a conversation. */
export async function listComments(
  workspaceId: string,
  _viewerId: string,
): Promise<WorkspaceComment[]> {
  return (
    await api.get<{ comments: WorkspaceComment[] }>(
      `/workspaces/${workspaceId}/comments`,
    )
  ).comments;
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
  return (
    await api.post<{ comment: WorkspaceComment }>(
      `/workspaces/${input.workspaceId}/comments`,
      { body: input.body, replyTo: input.replyTo, mentions: input.mentions },
    )
  ).comment;
}

export async function deleteComment(input: {
  workspaceId: string;
  commentId: string;
  viewerId: string;
}): Promise<void> {
  await api.delete(
    `/workspaces/${input.workspaceId}/comments/${input.commentId}`,
  );
}
