"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { deleteFile, listFiles, uploadFiles } from "@/services/files";
import type { WorkspaceFile } from "@/types";

export function useWorkspaceFiles(workspaceId: string | undefined) {
  const [files, setFiles] = useState<WorkspaceFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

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

  const upload = useCallback(
    async (incoming: File[]) => {
      if (!workspaceId || incoming.length === 0) return;
      setUploading(true);
      try {
        const { failed } = await uploadFiles(workspaceId, incoming);
        for (const { name, reason } of failed)
          toast.error(`${name}: ${reason}`);
        await reload();
      } finally {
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

  return { files, loading, error, uploading, reload, upload, remove };
}
