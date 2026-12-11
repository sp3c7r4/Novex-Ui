"use client";

import { useCallback, useEffect, useState } from "react";
import { listWorkspaces } from "@/services/workspaces";
import type { Workspace } from "@/types";

/* @info - refreshKey reloads the list when it changes (the rail passes the current
   slug, so a workspace just created or joined appears after navigation). The old
   list stays on screen while it reloads. */
export function useWorkspaces(
  viewerId: string | undefined,
  refreshKey?: string,
) {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!viewerId) return;
    setLoading(true);
    setError(null);
    try {
      setWorkspaces(await listWorkspaces(viewerId));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load your workspaces.",
      );
    } finally {
      setLoading(false);
    }
  }, [viewerId]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: refreshKey is a deliberate trigger
  useEffect(() => {
    void reload();
  }, [reload, refreshKey]);

  return { workspaces, loading, error, reload };
}
