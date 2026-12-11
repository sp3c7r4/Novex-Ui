"use client";

import { useCallback, useRef, useState } from "react";
import { uploadAttachment } from "@/services/chat";
import type { ComposerAttachment } from "@/types";

/* @info - Chat-only attachments. They are never added to the workspace knowledge
   base, so members and admins use the same path here. */
export function useAttachments() {
  const [items, setItems] = useState<ComposerAttachment[]>([]);
  const controllers = useRef(new Map<string, AbortController>());

  const patch = useCallback((id: string, next: Partial<ComposerAttachment>) => {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, ...next } : item)),
    );
  }, []);

  const run = useCallback(
    async (id: string, file: File) => {
      const controller = new AbortController();
      controllers.current.set(id, controller);
      patch(id, { status: "uploading", progress: 0 });
      try {
        await uploadAttachment(
          file,
          (progress) => patch(id, { progress }),
          controller.signal,
        );
        patch(id, { status: "ready", progress: 100 });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        patch(id, { status: "failed" });
      } finally {
        controllers.current.delete(id);
      }
    },
    [patch],
  );

  const addFiles = useCallback(
    (files: File[]) => {
      const next = files.map<ComposerAttachment>((file) => ({
        id: `att-${crypto.randomUUID()}`,
        name: file.name,
        kind: "file",
        size: file.size,
        status: "uploading",
        progress: 0,
        file,
      }));
      setItems((current) => [...current, ...next]);
      for (const item of next) if (item.file) void run(item.id, item.file);
    },
    [run],
  );

  const addLink = useCallback((url: string) => {
    setItems((current) => [
      ...current,
      {
        id: `att-${crypto.randomUUID()}`,
        name: url,
        kind: "link",
        size: 0,
        status: "ready",
        progress: 100,
      },
    ]);
  }, []);

  const remove = useCallback((id: string) => {
    controllers.current.get(id)?.abort();
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const retry = useCallback(
    (id: string) => {
      const item = items.find((entry) => entry.id === id);
      if (item?.file) void run(id, item.file);
    },
    [items, run],
  );

  const clear = useCallback(() => setItems([]), []);

  return { items, addFiles, addLink, remove, retry, clear };
}
