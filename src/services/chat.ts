import type {
  ChatMessage,
  ChatThread,
  Citation,
  Feedback,
  MessageSteps,
  SendMessageInput,
  SourceRef,
} from "@/types";
import type { MockFile } from "./mock-db";
import { newId, readDb, timestamp, wait, writeDb } from "./mock-db";

/* TODO(backend): GET/POST /workspaces/:id/threads,
   GET /threads/:id/messages, POST /threads/:id/messages (SSE stream),
   POST /messages/:id/feedback.
   streamAnswer below is the seam: keep the signature, swap the body for a
   fetch + ReadableStream reader through the API client. */

export async function listThreads(
  workspaceId: string,
  viewerId: string,
): Promise<ChatThread[]> {
  await wait(220);
  const db = readDb();
  const ownThreadIds = new Set(
    db.messages
      .filter((message) => message.workspaceId === workspaceId)
      .map((message) => message.threadId),
  );
  return db.threads
    .filter((thread) => thread.workspaceId === workspaceId)
    .filter(
      (thread) =>
        ownThreadIds.has(thread.id) || thread.id === `draft-${viewerId}`,
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function createThread(
  workspaceId: string,
  viewerId: string,
): Promise<ChatThread> {
  await wait(180);
  const db = readDb();
  const thread: ChatThread = {
    workspaceId,
    id: newId("thread"),
    title: "New chat",
    createdAt: timestamp(),
    updatedAt: timestamp(),
  };
  db.threads.push(thread);
  writeDb(db);
  void viewerId;
  return thread;
}

export async function renameThread(
  threadId: string,
  title: string,
): Promise<void> {
  await wait(120);
  const db = readDb();
  const thread = db.threads.find((entry) => entry.id === threadId);
  if (!thread) return;
  thread.title = title.trim().slice(0, 80) || thread.title;
  writeDb(db);
}

export async function deleteThread(threadId: string): Promise<void> {
  await wait(160);
  const db = readDb();
  db.threads = db.threads.filter((entry) => entry.id !== threadId);
  db.messages = db.messages.filter((entry) => entry.threadId !== threadId);
  /* @info - A deleted chat must not stay reachable through an old share link. */
  db.shares = db.shares?.filter((entry) => entry.threadId !== threadId);
  writeDb(db);
}

/* TODO(backend): POST /workspaces/:id/attachments (multipart, chat-only, never
   added to the knowledge base). The mock ticks progress and fails above 25 MB so
   the failed + retry state is reachable. */
export async function uploadAttachment(
  input: { name: string; size: number },
  onProgress: (percent: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  for (let percent = 0; percent < 100; percent += 20) {
    await wait(220);
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    onProgress(percent + 20);
  }
  if (input.size > 25 * 1024 * 1024) {
    throw new Error("This file is larger than 25 MB.");
  }
}

export async function listMessages(
  workspaceId: string,
  threadId: string,
): Promise<ChatMessage[]> {
  await wait(240);
  return readDb()
    .messages.filter(
      (message) =>
        message.workspaceId === workspaceId && message.threadId === threadId,
    )
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function recordFeedback(
  messageId: string,
  feedback: Feedback,
  comment?: string,
): Promise<void> {
  await wait(160);
  const db = readDb();
  const message = db.messages.find((entry) => entry.id === messageId);
  if (!message) return;
  message.feedback = feedback;
  message.feedbackComment = comment;
  writeDb(db);
}

function pickFile(
  files: MockFile[],
  input: SendMessageInput,
): MockFile | undefined {
  const ready = files.filter((file) => file.status === "ready");

  /* @info - A mentioned file that is still processing (or failed) cannot be
     grounded on, which is exactly the "couldn't find it" state we want to show. */
  if (input.mentionFileId) {
    const mentioned = files.find((file) => file.id === input.mentionFileId);
    return mentioned && mentioned.status === "ready" ? mentioned : undefined;
  }

  const words = input.content
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 3);
  const keyword = ready.find((file) => {
    const haystack = file.name.toLowerCase();
    return words.some((word) => haystack.includes(word));
  });

  // ponytail: mock retriever returns the nearest ready file; a real one ranks chunks.
  return keyword ?? ready[0];
}

function scopeOf(
  files: MockFile[],
  input: SendMessageInput,
): SourceRef | undefined {
  const file = files.find((entry) => entry.id === input.mentionFileId);
  return file ? { fileId: file.id, title: file.name } : undefined;
}

function shapeAnswer(
  input: SendMessageInput,
  file: MockFile,
): { content: string; citations: Citation[]; thought: string } {
  const citation: Citation = {
    workspaceId: input.workspaceId,
    fileId: file.id,
    fileName: file.name,
    page: file.pages ? Math.min(3, file.pages) : undefined,
    section: file.type === "docx" ? "Notes" : undefined,
    snippet:
      "The cell needs energy to stay alive, and it gets that energy from a chain of reactions rather than a single step.",
  };

  if (input.mode === "quiz") {
    return {
      citations: [citation],
      thought: "Picking three recall questions that match the file's stages.",
      content: `Three quick checks from ${file.name} [[1]]:\n\n1. What are the two main inputs this process needs?\n2. Which part of the cell performs the work, and what does it release?\n3. Give one everyday example of this process happening.\n\nReply with an answer and I will mark it.`,
    };
  }

  if (input.mode === "mentor") {
    return {
      citations: [citation],
      thought: "Turning the gap in the file into one specific question.",
      content: `Here is a question you can take to your mentor, drawn from ${file.name} [[1]]:\n\n"When a cell is deprived of oxygen, how quickly does ATP production drop and what is the fallback path? I understand the aerobic route but not what replaces it."\n\nWant it shorter or more specific?`,
    };
  }

  return {
    citations: [citation],
    thought:
      "Finding the passage that explains the main idea, then ordering the stages.",
    content: `## The core idea\n\nThe cell needs energy to stay alive, and it gets that energy from a chain of reactions rather than a single step [[1]].\n\n- The file walks through the stages **in order**.\n- It gives the naming you need for an exam.\n\n## Stages at a glance\n\n1. Glucose is broken down.\n2. Energy is captured in ATP.\n3. Waste is released.\n\n| Stage | Output |\n| --- | --- |\n| Breakdown | Smaller molecules |\n| Capture | ATP |\n\nAsk me to go one level deeper on any stage.`,
  };
}

export async function streamAnswer(
  input: SendMessageInput,
  onChunk: (chunk: string) => void,
  signal?: AbortSignal,
  onSteps?: (steps: MessageSteps) => void,
): Promise<ChatMessage> {
  const db = readDb();
  const userMessage: ChatMessage = {
    workspaceId: input.workspaceId,
    id: newId("msg"),
    threadId: input.threadId,
    role: "user",
    content: input.content.trim(),
    citations: [],
    grounded: true,
    createdAt: timestamp(),
    status: "done",
    scope: scopeOf(db.files, input),
    attachments: input.attachments?.length ? input.attachments : undefined,
    mode: input.mode,
  };

  const file = pickFile(
    db.files.filter((entry) => entry.workspaceId === input.workspaceId),
    input,
  );
  const shaped = file
    ? shapeAnswer(input, file)
    : { content: "", citations: [] as Citation[], thought: "" };
  const viewed: SourceRef[] = file
    ? [{ fileId: file.id, title: file.name }]
    : [];
  const steps: MessageSteps = { thought: shaped.thought || undefined, viewed };
  const sources: SourceRef[] = db.files
    .filter((entry) => entry.workspaceId === input.workspaceId)
    .filter((entry) => entry.status === "ready")
    .slice(0, 4)
    .map((entry) => ({ fileId: entry.id, title: entry.name }));

  const assistant: ChatMessage = {
    workspaceId: input.workspaceId,
    id: newId("msg"),
    threadId: input.threadId,
    role: "assistant",
    content: "",
    citations: shaped.citations,
    grounded: Boolean(file),
    createdAt: timestamp(),
    status: "done",
    steps,
    sources: file ? sources : [],
  };

  const thread = db.threads.find((entry) => entry.id === input.threadId);
  if (thread) {
    thread.updatedAt = timestamp();
    if (thread.title === "New chat") {
      thread.title = input.content.slice(0, 48);
    }
  }
  db.messages.push(userMessage);
  writeDb(db);

  if (!file) {
    await wait(400);
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    db.messages.push({ ...assistant, content: "" });
    writeDb(db);
    return assistant;
  }

  onSteps?.(steps);
  await wait(500);
  const chunks = shaped.content.split(/(\s+)/);
  let streamed = "";
  for (const chunk of chunks) {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    await wait(18);
    streamed += chunk;
    onChunk(chunk);
  }

  const saved = { ...assistant, content: streamed };
  const latest = readDb();
  latest.messages.push(saved);
  writeDb(latest);
  return saved;
}
