/* @info - Role lives on the membership, never on the account: the same user can be
   admin in one workspace and member in another. */
export type WorkspaceRole = "admin" | "member";

export interface Workspace {
  workspaceId: string;
  id: string;
  name: string;
  slug: string;
  locked: boolean;
  role: WorkspaceRole;
  memberCount: number;
  fileCount: number;
  /** small data URL today; a storage URL once the backend exists */
  logoUrl?: string;
  createdAt: string;
}

export interface WorkspaceMember {
  workspaceId: string;
  userId: string;
  name: string;
  email: string;
  role: WorkspaceRole;
  joinedAt: string;
}

/* @info - A note left in the workspace's Comments tab. Body is plain text from a
   user: render it as text, never as HTML. */
export interface WorkspaceComment {
  workspaceId: string;
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: string;
  /** set on a reply: the comment it answers, at any depth */
  parentId?: string;
  /** a deleted comment that still has replies stays as an empty marker */
  deletedAt?: string;
  /** people tagged with "@Name" in the body; names as they were when tagged */
  mentions?: { userId: string; name: string }[];
}

export type InviteStatus = "pending" | "accepted" | "revoked";

export interface WorkspaceInvite {
  workspaceId: string;
  id: string;
  token: string;
  email: string;
  status: InviteStatus;
  createdAt: string;
}

export type FileStatus = "processing" | "ready" | "failed";
export type FileType = "pdf" | "docx" | "pptx" | "txt" | "md";

export interface WorkspaceFile {
  workspaceId: string;
  id: string;
  name: string;
  type: FileType;
  sizeBytes: number;
  status: FileStatus;
  pages?: number;
  uploadedAt: string;
}

export interface InvitePreview {
  workspaceId: string;
  workspaceName: string;
  workspaceSlug: string;
  invitedByName: string;
  email: string;
  token: string;
  locked: boolean;
  state: "valid" | "expired" | "invalid";
}

export function fileTypeOf(name: string): FileType {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf") return "pdf";
  if (ext === "docx" || ext === "doc") return "docx";
  if (ext === "pptx" || ext === "ppt") return "pptx";
  if (ext === "md") return "md";
  return "txt";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
