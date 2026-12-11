"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import type { ReactNode } from "react";
import { AuthAvatars } from "./AuthAvatars";

/* @info - Shared chrome for /signin and /signup: one centred form with the AI faces around it. */
export function AuthShell({
  title,
  subtitle,
  tabs,
  children,
}: {
  title: string;
  subtitle: string;
  tabs: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-background">
      <div className="relative flex min-h-dvh items-center justify-center px-5 py-10 sm:px-8">
        <AuthAvatars />
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="relative z-10 w-full max-w-[360px]"
        >
          <div className="mb-8 flex flex-col items-center gap-4 text-center">
            <Link
              href="/"
              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-card transition-colors hover:bg-accent"
              aria-label="Novex home"
            >
              {/* The brand file is white; a mask paints it in the theme's ink. */}
              <span
                aria-hidden="true"
                className="h-[22px] w-5 bg-foreground"
                style={{
                  mask: "url(/brand/novex-mark.svg) center / contain no-repeat",
                }}
              />
            </Link>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
              <p className="mt-1.5 text-[13px] text-muted-foreground">
                {subtitle}
              </p>
            </div>
            {tabs}
          </div>

          {children}
        </motion.div>
      </div>
    </div>
  );
}
