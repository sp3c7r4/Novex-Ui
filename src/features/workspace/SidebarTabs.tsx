"use client";

import { motion } from "framer-motion";
import { useId } from "react";
import { cn } from "@/lib/utils";

export type SidebarTab = "history" | "files" | "comments";

const TABS: { value: SidebarTab; label: string }[] = [
  { value: "history", label: "History" },
  { value: "files", label: "Files" },
  { value: "comments", label: "Comments" },
];

/* @info - Same sliding pill as the auth Log in / Sign up switcher. The layoutId is
   per instance because the desktop sidebar and the mobile drawer can both be mounted. */
export function SidebarTabs({
  value,
  onChange,
}: {
  value: SidebarTab;
  onChange: (value: SidebarTab) => void;
}) {
  const pillId = useId();
  return (
    <div
      role="tablist"
      aria-label="Sidebar view"
      className="mx-3 mt-4 grid grid-cols-3 items-center rounded-xl bg-foreground/[0.05] p-1"
    >
      {TABS.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={value === tab.value}
          onClick={() => onChange(tab.value)}
          className={cn(
            "relative rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            value === tab.value
              ? "text-foreground"
              : "text-muted-foreground hover:text-foreground/80",
          )}
        >
          {value === tab.value && (
            <motion.div
              layoutId={pillId}
              className="absolute inset-0 rounded-lg bg-foreground/10"
              transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
            />
          )}
          <span className="relative z-10">{tab.label}</span>
        </button>
      ))}
    </div>
  );
}
