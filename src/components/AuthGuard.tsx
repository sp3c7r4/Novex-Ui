"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { WorkspaceShellSkeleton } from "@/features/workspace/WorkspaceSkeleton";
import { ApiError } from "@/lib/api-client";
import { getMe } from "@/services/auth";
import { useAppStore } from "@/store/useAppStore";

/* The stored user is only a hint for the first paint; the server decides.
   Checked once per page load, not on every navigation. */
let verifying = false;

/* @info - The `mounted` gate matters: during hydration zustand serves the server
   snapshot (no user), so redirecting on the first render bounces signed-in users. */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAppStore((state) => state.user);
  const setUser = useAppStore((state) => state.setUser);
  const clearSession = useAppStore((state) => state.signOut);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !user || verifying) return;
    verifying = true;
    getMe().then(setUser, (error) => {
      verifying = false;
      /* Only a definite "signed out" ends the session; offline keeps it. */
      if (error instanceof ApiError && error.status === 401) clearSession();
    });
  }, [mounted, user, setUser, clearSession]);

  useEffect(() => {
    if (!mounted || user) return;
    const target = pathname ? `?redirect=${encodeURIComponent(pathname)}` : "";
    router.replace(`/signin${target}`);
  }, [mounted, user, pathname, router]);

  if (!mounted || !user) {
    return <WorkspaceShellSkeleton />;
  }

  return <>{children}</>;
}
