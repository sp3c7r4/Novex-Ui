import type {
  ChatMessage,
  ChatThread,
  DeviceSession,
  NotificationPrefs,
  ThreadShare,
  User,
  WorkspaceComment,
  WorkspaceFile,
  WorkspaceInvite,
  WorkspaceMember,
} from "@/types";

/* @info - Frontend-only stand-in for the API. One in-memory database persisted to
   localStorage so waves of reloads keep their data. Every service below reads and
   writes here; swapping in the real backend means replacing the service bodies,
   not the components. */

export interface MockUser extends User {
  password: string;
}

export interface WorkspaceRecord {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  locked: boolean;
  logoUrl?: string;
  createdAt: string;
}

export interface MockFile extends WorkspaceFile {
  /** files flip from "processing" to "ready" once this passes */
  readyAt?: number;
}

export interface MockDb {
  users: MockUser[];
  workspaces: WorkspaceRecord[];
  members: WorkspaceMember[];
  invites: WorkspaceInvite[];
  files: MockFile[];
  threads: ChatThread[];
  messages: ChatMessage[];
  /* @info - Optional so a database saved before these existed still loads. */
  sessions?: DeviceSession[];
  notificationPrefs?: Record<string, NotificationPrefs>;
  shares?: ThreadShare[];
  comments?: WorkspaceComment[];
}

const STORAGE_KEY = "boycode.mock.v1";
const now = "2026-02-10T09:00:00.000Z";

const password = "password";

function seed(): MockDb {
  return {
    users: [
      {
        id: "u-ada",
        firstName: "Ada",
        lastName: "Lovelace",
        email: "ada@example.com",
        username: "ada",
        createdAt: now,
        password,
      },
      {
        id: "u-grace",
        firstName: "Grace",
        lastName: "Hopper",
        email: "grace@example.com",
        username: "grace",
        createdAt: now,
        password,
      },
      {
        id: "u-kemi",
        firstName: "Kemi",
        lastName: "Adeyemi",
        email: "kemi@example.com",
        username: "kemi",
        createdAt: now,
        password,
      },
    ],
    workspaces: [
      {
        id: "ws-bio",
        name: "Biology 101",
        slug: "biology-101",
        ownerId: "u-ada",
        locked: false,
        createdAt: now,
      },
      {
        id: "ws-res",
        name: "Research Methods",
        slug: "research-methods",
        ownerId: "u-grace",
        locked: false,
        createdAt: now,
      },
    ],
    members: [
      {
        workspaceId: "ws-bio",
        userId: "u-ada",
        name: "Ada Lovelace",
        email: "ada@example.com",
        role: "admin",
        joinedAt: now,
      },
      {
        workspaceId: "ws-bio",
        userId: "u-grace",
        name: "Grace Hopper",
        email: "grace@example.com",
        role: "member",
        joinedAt: now,
      },
      {
        workspaceId: "ws-bio",
        userId: "u-kemi",
        name: "Kemi Adeyemi",
        email: "kemi@example.com",
        role: "member",
        joinedAt: now,
      },
      {
        workspaceId: "ws-res",
        userId: "u-grace",
        name: "Grace Hopper",
        email: "grace@example.com",
        role: "admin",
        joinedAt: now,
      },
      {
        workspaceId: "ws-res",
        userId: "u-ada",
        name: "Ada Lovelace",
        email: "ada@example.com",
        role: "member",
        joinedAt: now,
      },
    ],
    invites: [
      {
        workspaceId: "ws-bio",
        id: "inv-1",
        token: "bio-invite-2026",
        email: "newstudent@example.com",
        status: "pending",
        createdAt: now,
      },
    ],
    files: [
      {
        workspaceId: "ws-bio",
        id: "file-1",
        name: "Week 1 - Cell Structure.pdf",
        type: "pdf",
        sizeBytes: 2_400_000,
        status: "ready",
        pages: 24,
        uploadedAt: now,
      },
      {
        workspaceId: "ws-bio",
        id: "file-2",
        name: "Week 2 - Photosynthesis.pdf",
        type: "pdf",
        sizeBytes: 1_800_000,
        status: "processing",
        pages: 18,
        uploadedAt: now,
        readyAt: Date.now() + 60_000,
      },
      {
        workspaceId: "ws-bio",
        id: "file-3",
        name: "Lab Notes.docx",
        type: "docx",
        sizeBytes: 240_000,
        status: "ready",
        pages: 6,
        uploadedAt: now,
      },
      {
        workspaceId: "ws-bio",
        id: "file-4",
        name: "Reading List.md",
        type: "md",
        sizeBytes: 4_000,
        status: "failed",
        uploadedAt: now,
      },
      {
        workspaceId: "ws-res",
        id: "file-5",
        name: "Survey Design.pdf",
        type: "pdf",
        sizeBytes: 900_000,
        status: "ready",
        pages: 12,
        uploadedAt: now,
      },
    ],
    threads: [
      {
        workspaceId: "ws-bio",
        id: "thread-1",
        title: "Cell structure basics",
        createdAt: now,
        updatedAt: now,
      },
    ],
    messages: [
      {
        workspaceId: "ws-bio",
        id: "msg-1",
        threadId: "thread-1",
        role: "user",
        content: "What does the mitochondria do?",
        citations: [],
        grounded: true,
        createdAt: now,
      },
      {
        workspaceId: "ws-bio",
        id: "msg-2",
        threadId: "thread-1",
        role: "assistant",
        content:
          "The mitochondria makes the energy a cell runs on. It takes in glucose and oxygen and releases ATP, which powers everything from muscle contraction to protein building. Think of it as the cell's power station: no ATP, no work.",
        citations: [
          {
            workspaceId: "ws-bio",
            fileId: "file-1",
            fileName: "Week 1 - Cell Structure.pdf",
            page: 12,
          },
          {
            workspaceId: "ws-bio",
            fileId: "file-3",
            fileName: "Lab Notes.docx",
            section: "Week 1 lab",
          },
        ],
        grounded: true,
        createdAt: now,
      },
    ],
    comments: [
      {
        workspaceId: "ws-bio",
        id: "comment-1",
        authorId: "u-grace",
        authorName: "Grace Hopper",
        body: "Could someone upload the Week 3 slides? The lab questions refer to them.",
        createdAt: now,
      },
      {
        workspaceId: "ws-bio",
        id: "comment-2",
        authorId: "u-ada",
        authorName: "Ada Lovelace",
        body: "On it. They will be up before Friday.",
        createdAt: "2026-02-10T09:30:00.000Z",
        parentId: "comment-1",
      },
    ],
  };
}

let cache: MockDb | null = null;

export function readDb(): MockDb {
  if (cache) return cache;

  if (typeof window !== "undefined") {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        cache = JSON.parse(raw) as MockDb;
        return cache;
      } catch {
        // fall through to a fresh seed
      }
    }
  }

  cache = seed();
  writeDb(cache);
  return cache;
}

export function writeDb(db: MockDb): void {
  cache = db;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }
}

export function resetDb(): void {
  cache = null;
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}

export function wait(ms = 350): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function newId(prefix: string): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${random}`;
}

export function timestamp(): string {
  return new Date().toISOString();
}
