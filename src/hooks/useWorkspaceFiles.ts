"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { checkUpload } from "@/lib/file-rules";
import { deleteFile, listFiles, uploadFiles } from "@/services/files";
import type { WorkspaceFile } from "@/types";

/* A file being sent right now. It has a tile of its own from the moment it is
   chosen, so the sidebar never has to spin a loader over the add button. */
export interface PendingUpload {
  id: string;
  name: string;
  sizeBytes: number;
  percent: number;
}

export function useWorkspaceFiles(workspaceId: string | undefined) {
  const [files, setFiles] = useState<WorkspaceFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const seq = useRef(0);

  const reload = useCallback(async () => {
    if (!workspaceId) return;
    try {
      const next = await listFiles(workspaceId);
      setFiles(next);
      setError(null);
      return next;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load files.");
      return [];
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  /* @info - The server checks each new file in a queue; poll while any file is
     still processing so the badge updates without a refresh. */
  useEffect(() => {
    const processing = files.some((file) => file.status === "processing");
    if (!processing) {
      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = null;
      return;
    }
    if (pollRef.current) return;
    pollRef.current = setInterval(() => {
      void reload();
    }, 3000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = null;
    };
  }, [files, reload]);

  /* @info - The size and type are checked here first, with the server's own
     numbers, so an oversized file never becomes a request that dies and shows
     up as "could not reach". Accepted files get a tile straight away. */
  const upload = useCallback(
    async (incoming: File[]) => {
      if (!workspaceId || incoming.length === 0) return;
      const accepted: { file: File; id: string }[] = [];
      for (const file of incoming) {
        const reason = checkUpload(file.name, file.size);
        if (reason) {
          toast.error(`${file.name}: ${reason}`);
          continue;
        }
        accepted.push({ file, id: `pending-${Date.now()}-${++seq.current}` });
      }
      if (accepted.length === 0) return;

      setPending((current) => [
        ...current,
        ...accepted.map(({ file, id }) => ({
          id,
          name: file.name,
          sizeBytes: file.size,
          percent: 0,
        })),
      ]);
      setUploading(true);
      try {
        const { failed } = await uploadFiles(
          workspaceId,
          accepted.map((entry) => entry.file),
          (index, percent) => {
            const id = accepted[index]?.id;
            if (!id) return;
            setPending((current) =>
              current.map((entry) =>
                entry.id === id ? { ...entry, percent } : entry,
              ),
            );
          },
        );
        for (const { name, reason } of failed)
          toast.error(`${name}: ${reason}`);
        await reload();
      } finally {
        setPending([]);
        setUploading(false);
      }
    },
    [workspaceId, reload],
  );

  const remove = useCallback(
    async (fileId: string) => {
      if (!workspaceId) return;
      await deleteFile(workspaceId, fileId);
      await reload();
    },
    [workspaceId, reload],
  );

  return { files, loading, error, uploading, pending, reload, upload, remove };
}
