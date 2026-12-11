"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

export type AuthMode = "login" | "signup";

/* @info - Restores the original sliding pill switcher. Both auth screens are real
   routes now, so a tap navigates instead of toggling local state, and the
   `redirect` param survives the hop. */
export function AuthModeTabs({
  mode,
  redirect,
}: {
  mode: AuthMode;
  redirect: string;
}) {
  const router = useRouter();

  const go = (next: AuthMode) => {
    if (next === mode) return;
    const target = next === "login" ? "/signin" : "/signup";
    const query =
      redirect && redirect !== "/dashboard"
        ? `?redirect=${encodeURIComponent(redirect)}`
        : "";
    router.push(`${target}${query}`);
  };

  return (
    <div className="flex items-center rounded-lg bg-muted p-1">
      {(["login", "signup"] as const).map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => go(item)}
          aria-pressed={mode === item}
          className={cn(
            "relative rounded-md px-5 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            mode === item
              ? "text-foreground"
              : "text-muted-foreground hover:text-foreground/80",
          )}
        >
          {mode === item && (
            <motion.div
              layoutId="auth-tab"
              className="absolute inset-0 rounded-md bg-card"
              transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
            />
          )}
          <span className="relative z-10">
            {item === "login" ? "Log in" : "Sign up"}
          </span>
        </button>
      ))}
    </div>
  );
}
