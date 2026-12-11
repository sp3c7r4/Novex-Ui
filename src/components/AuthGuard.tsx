"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { WorkspaceShellSkeleton } from "@/features/workspace/WorkspaceSkeleton";
import { ApiError } from "@/lib/api-client";
import { WELCOME_FLAG } from "@/lib/onboarding";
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

  /* A new account finishes onboarding before it sees the dashboard. */
  useEffect(() => {
    if (!mounted || !user || user.onboarded !== false) return;
    const back = pathname ? `?redirect=${encodeURIComponent(pathname)}` : "";
    router.replace(`/onboarding${pathname === "/dashboard" ? "" : back}`);
  }, [mounted, user, pathname, router]);

  /* Onboarding sets this flag; the welcome shows once, on the first screen after. */
  useEffect(() => {
    if (!mounted || !user || user.onboarded === false) return;
    if (sessionStorage.getItem(WELCOME_FLAG) !== "1") return;
    sessionStorage.removeItem(WELCOME_FLAG);
    toast.success(`Welcome to Novex, ${user.firstName}.`, {
      description: "Your dashboard is ready.",
    });
  }, [mounted, user]);

  useEffect(() => {
    if (!mounted || user) return;
    const target = pathname ? `?redirect=${encodeURIComponent(pathname)}` : "";
    router.replace(`/signin${target}`);
  }, [mounted, user, pathname, router]);

  if (!mounted || !user || user.onboarded === false) {
    return <WorkspaceShellSkeleton />;
  }

  return <>{children}</>;
}
