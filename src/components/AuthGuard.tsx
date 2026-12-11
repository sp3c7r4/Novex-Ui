"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { WorkspaceShellSkeleton } from "@/features/workspace/WorkspaceSkeleton";
import { useAppStore } from "@/store/useAppStore";

/* @info - The `mounted` gate matters: during hydration zustand serves the server
   snapshot (no user), so redirecting on the first render bounces signed-in users. */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAppStore((state) => state.user);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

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
