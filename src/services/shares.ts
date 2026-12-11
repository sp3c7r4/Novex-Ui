import { ApiError, api } from "@/lib/api-client";
import type { ShareAccess, SharedChat, ThreadShare } from "@/types";

/* @info - Share links live on the server (backend/src/modules/share): admins
   share their own chats with workspace members, or turn the link off. There is
   no public option (users may be minors). */

export async function getShare(
  workspaceId: string,
  threadId: string,
): Promise<ThreadShare | null> {
  return (
    await api.get<{ share: ThreadShare | null }>(
      `/workspaces/${workspaceId}/chats/${threadId}/share`,
    )
  ).share;
}

export async function setShareAccess(input: {
  threadId: string;
  workspaceId: string;
  viewerId: string;
  access: ShareAccess;
}): Promise<ThreadShare> {
  return (
    await api.put<{ share: ThreadShare }>(
      `/workspaces/${input.workspaceId}/chats/${input.threadId}/share`,
      { access: input.access },
    )
  ).share;
}

/* The server answers 404 (off or unknown), 401 (sign in) or 403 (not a
   member); the page shows each as its own state. */
export async function getSharedChat(
  token: string,
  _viewerId: string | null,
): Promise<SharedChat> {
  try {
    return (
      await api.get<{ shared: SharedChat }>(
        `/shares/${encodeURIComponent(token)}`,
      )
    ).shared;
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) return { status: "sign-in" };
      if (error.status === 403) return { status: "forbidden" };
    }
    return { status: "not-found" };
  }
}
