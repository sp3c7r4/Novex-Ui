import { type FileType, fileTypeOf, type WorkspaceFile } from "@/types";
import type { MockFile } from "./mock-db";
import { newId, readDb, timestamp, wait, writeDb } from "./mock-db";

/* TODO(backend): POST /workspaces/:id/files (multipart), GET /workspaces/:id/files,
   DELETE /workspaces/:id/files/:fileId. Processing status arrives by polling or
   a websocket event; the mock flips it on a timestamp instead. */

function settle(file: MockFile): MockFile {
  if (
    file.status === "processing" &&
    file.readyAt &&
    Date.now() > file.readyAt
  ) {
    return { ...file, status: "ready", readyAt: undefined };
  }
  return file;
}

export async function listFiles(workspaceId: string): Promise<WorkspaceFile[]> {
  await wait(260);
  const db = readDb();
  let changed = false;
  db.files = db.files.map((file) => {
    const next = settle(file);
    if (next !== file) changed = true;
    return next;
  });
  if (changed) writeDb(db);
  return db.files.filter((file) => file.workspaceId === workspaceId);
}

export async function uploadFiles(
  workspaceId: string,
  incoming: { name: string; size: number }[],
): Promise<WorkspaceFile[]> {
  await wait(700);
  const db = readDb();
  const created: MockFile[] = incoming.map((file) => {
    const type: FileType = fileTypeOf(file.name);
    return {
      workspaceId,
      id: newId("file"),
      name: file.name,
      type,
      sizeBytes: file.size,
      status: type === "md" || type === "txt" ? "ready" : "processing",
      pages: type === "md" || type === "txt" ? undefined : 1,
      uploadedAt: timestamp(),
      readyAt: type === "md" || type === "txt" ? undefined : Date.now() + 8_000,
    };
  });
  db.files.push(...created);
  writeDb(db);
  return created;
}

export async function deleteFile(
  workspaceId: string,
  fileId: string,
): Promise<void> {
  await wait(320);
  const db = readDb();
  db.files = db.files.filter(
    (file) => !(file.workspaceId === workspaceId && file.id === fileId),
  );
  writeDb(db);
}
