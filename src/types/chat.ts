export type ChatMode = "explain" | "quiz" | "mentor";
export type MessageRole = "user" | "assistant";
export type Feedback = "up" | "down";

export interface Citation {
  workspaceId: string;
  fileId: string;
  fileName: string;
  page?: number;
  section?: string;
  /** short excerpt shown in the hover preview card */
  snippet?: string;
}

export interface SourceRef {
  fileId: string;
  title: string;
}

/* @info - Process steps shown above an answer. "thought" is the model's short
   reasoning summary; "viewed" is the workspace files it searched. */
export interface MessageSteps {
  thought?: string;
  viewed: SourceRef[];
}

export type MessageStatus = "streaming" | "done" | "stopped" | "error";

export interface ChatMessage {
  workspaceId: string;
  id: string;
  threadId: string;
  role: MessageRole;
  content: string;
  citations: Citation[];
  /** false when the assistant could not ground the answer in the workspace files */
  grounded: boolean;
  feedback?: Feedback;
  feedbackComment?: string;
  createdAt: string;
  /* @info - Optional so threads saved before this field still load. */
  steps?: MessageSteps;
  sources?: SourceRef[];
  status?: MessageStatus;
  /** the file a user message was scoped to with @ */
  scope?: SourceRef;
  /** chat-only attachments sent with a user message */
  attachments?: { name: string }[];
  /** mode a user message was sent in, so regenerate can reuse it */
  mode?: ChatMode;
}

export interface ChatThread {
  workspaceId: string;
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

/* @info - Who can open a chat through its share link. "private" means the link is
   off. The token stays the same when access changes, so a link that was turned off
   and on again keeps working. */
/* No public option: users may be minors (decision B, 2026-12-11). */
export type ShareAccess = "private" | "members";

export interface ThreadShare {
  threadId: string;
  workspaceId: string;
  token: string;
  access: ShareAccess;
  updatedAt: string;
}

export type SharedChat =
  | {
      status: "ok";
      workspaceName: string;
      thread: ChatThread;
      messages: ChatMessage[];
      access: ShareAccess;
    }
  | { status: "not-found" }
  | { status: "sign-in" }
  | { status: "forbidden" };

export interface SendMessageInput {
  workspaceId: string;
  threadId: string;
  content: string;
  mode: ChatMode;
  mentionFileId?: string | null;
  /** TODO(backend): chat-only attachments, uploaded separately and referenced by id */
  attachments?: { name: string }[];
}

export type AttachmentStatus = "uploading" | "ready" | "failed";

export interface ComposerAttachment {
  id: string;
  name: string;
  kind: "file" | "link";
  size: number;
  status: AttachmentStatus;
  /** 0 to 100 */
  progress: number;
  /** kept so a failed upload can be retried */
  file?: File;
}

export const CHAT_MODES: { value: ChatMode; label: string }[] = [
  { value: "explain", label: "Explain simply" },
  { value: "quiz", label: "Quiz me" },
  { value: "mentor", label: "Prepare a mentor question" },
];
