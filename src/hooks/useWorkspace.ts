"use client";

import { useCallback, useEffect, useState } from "react";
import { ServiceError } from "@/services/errors";
import { getWorkspaceBySlug } from "@/services/workspaces";
import type { Workspace } from "@/types";

export type WorkspaceState =
  | "loading"
  | "ready"
  | "not-found"
  | "forbidden"
  | "locked"
  | "error";

export function useWorkspace(
  slug: string | undefined,
  viewerId: string | undefined,
) {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [state, setState] = useState<WorkspaceState>("loading");
  const [message, setMessage] = useState<string | null>(null);

  /* @info - silent reloads keep the screen (and the open chat) in place; only the
     first load and a slug change show the skeleton. */
  const load = useCallback(
    async (silent = false) => {
      if (!slug || !viewerId) return;
      if (!silent) setState("loading");
      setMessage(null);
      try {
        setWorkspace(await getWorkspaceBySlug(slug, viewerId));
        setState("ready");
      } catch (error) {
        setWorkspace(null);
        if (error instanceof ServiceError) {
          setState(
            error.code === "not-found"
              ? "not-found"
              : error.code === "forbidden" || error.code === "locked"
                ? error.code
                : "error",
          );
          setMessage(error.message);
        } else {
          setState("error");
          setMessage(
            error instanceof Error
              ? error.message
              : "Could not load this workspace.",
          );
        }
      }
    },
    [slug, viewerId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  return { workspace, state, message, reload: () => load(true) };
}
