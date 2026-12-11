"use client";

import { motion } from "framer-motion";
import { Loader2, MessageSquare, Plus } from "lucide-react";
import { useState } from "react";
import { FILE_TYPES, type FileType, WsAvatar } from "./primitives";

/* @info - The hero window's sidebar. The tabs switch like the real app's, with sample
   content only. */

const TABS = ["Files", "History", "Members"] as const;
type Tab = (typeof TABS)[number];

const FILES: [string, FileType, string, boolean?][] = [
  ["Cell Division.pdf", "pdf", "2.4 MB · 38 pp"],
  ["Lecture 6.pptx", "pptx", "5.1 MB · 54 pp"],
  ["Lab handbook.docx", "docx", "318 KB · 12 pp"],
  ["Lecture 7.pptx", "pptx", "4.8 MB", true],
  ["Glossary.md", "md", "4 KB"],
  ["Reading list.txt", "txt", "1 KB"],
];

const HISTORY: [string, string][] = [
  ["Chromosomes in metaphase", "Today"],
  ["Osmosis in one line", "Today"],
  ["Lab report deadline", "Yesterday"],
  ["Summary of chapter 2", "Mon"],
  ["Enzymes and temperature", "Dec 4"],
  ["Past questions on cell cycle", "Dec 2"],
];

const MEMBERS: [string, string][] = [
  ["Ada Obi", "Admin"],
  ["Tunde Bello", "Member"],
  ["Ngozi Eze", "Member"],
  ["Kemi Ade", "Member"],
  ["Bayo Musa", "Member"],
  ["Chidi Nwosu", "Member"],
];

function SidebarFile({
  name,
  type,
  meta,
  processing,
}: {
  name: string;
  type: FileType;
  meta: string;
  processing?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col items-center rounded-xl px-2 pt-3 pb-2.5 text-center transition-colors hover:bg-white/[0.04]">
      <span className="relative flex h-16 w-[52px] items-end justify-center rounded-lg border border-white/10 bg-card pb-1.5">
        <span className="absolute top-0 right-0 size-3.5 rounded-tr-lg rounded-bl-md border-b border-l border-white/10 bg-muted" />
        <span
          className={`rounded px-1 text-[11px] font-semibold tracking-wide uppercase ${FILE_TYPES[type].tint}`}
        >
          {type}
        </span>
      </span>
      <span className="mt-2.5 w-full truncate text-xs leading-snug">
        {name}
      </span>
      <span className="mt-1 text-xs text-muted-foreground">{meta}</span>
      {processing && (
        <span className="mt-1.5 flex items-center gap-1 text-xs text-amber-400">
          <Loader2 className="size-3.5 animate-spin" />
          Processing
        </span>
      )}
    </div>
  );
}

export function MockSidebar() {
  const [tab, setTab] = useState<Tab>("Files");

  return (
    <div className="hidden px-4 py-5 md:block">
      <p className="px-1 text-[15px] font-medium">Biology 101</p>
      <p className="px-1 text-xs text-muted-foreground">
        12 files · 24 members
      </p>
      <div className="mt-5 flex rounded-xl bg-white/[0.05] p-1 text-[13px]">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
            className="relative flex-1 rounded-lg py-1.5 font-medium transition-colors focus-visible:ring-2 focus-visible:ring-glow/50 focus-visible:outline-none aria-[pressed=false]:text-muted-foreground aria-[pressed=false]:hover:text-foreground"
          >
            {tab === t && (
              <motion.span
                layoutId="mock-sidebar-tab"
                className="absolute inset-0 rounded-lg bg-white/10"
                transition={{ type: "spring", bounce: 0.15, duration: 0.35 }}
              />
            )}
            <span className="relative">{t}</span>
          </button>
        ))}
      </div>

      {tab === "Files" && (
        <div className="mt-3 grid grid-cols-2 gap-x-1 gap-y-2">
          {FILES.map(([name, type, meta, processing]) => (
            <SidebarFile
              key={name}
              name={name}
              type={type}
              meta={meta}
              processing={processing}
            />
          ))}
        </div>
      )}

      {tab === "History" && (
        <div className="mt-4">
          <span className="flex items-center gap-2 rounded-lg bg-white/[0.06] px-3 py-2 text-[13px] font-medium">
            <Plus className="size-4" strokeWidth={1.5} /> New chat
          </span>
          <ul className="mt-3 space-y-0.5">
            {HISTORY.map(([title, when], i) => (
              <li
                key={title}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors hover:bg-white/[0.04] ${i === 0 ? "bg-white/[0.06]" : ""}`}
              >
                <MessageSquare
                  className="size-3.5 shrink-0 text-muted-foreground"
                  strokeWidth={1.5}
                />
                <span className="flex-1 truncate">{title}</span>
                <span className="text-[11px] text-muted-foreground">
                  {when}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === "Members" && (
        <ul className="mt-4 space-y-0.5">
          {MEMBERS.map(([name, role]) => (
            <li
              key={name}
              className="flex items-center gap-3 rounded-lg px-2 py-2 text-[13px] transition-colors hover:bg-white/[0.04]"
            >
              <WsAvatar
                initials={name
                  .split(" ")
                  .map((w) => w[0])
                  .join("")}
                className="size-8 rounded-lg text-[11px]"
              />
              <span className="flex-1 truncate">{name}</span>
              <span className="text-[11px] text-muted-foreground">{role}</span>
            </li>
          ))}
          <li className="px-2 pt-2 text-xs text-muted-foreground">
            and 18 more
          </li>
        </ul>
      )}
    </div>
  );
}
