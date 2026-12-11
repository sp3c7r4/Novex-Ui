"use client";

import { motion } from "framer-motion";
import {
  AtSign,
  Check,
  Lock,
  MailPlus,
  MessagesSquare,
  PenLine,
  Upload,
  UserRound,
  Users,
} from "lucide-react";
import { useState } from "react";

type Role = "admin" | "member";

/* @info - Mirrors the role table in NOVEX.md. `member: false` means admin only. */
const CAPABILITIES = [
  [
    MessagesSquare,
    "Chat with your files",
    "Read every file and ask the assistant about it.",
    true,
  ],
  [
    Users,
    "See the members",
    "Names and roles of everyone in the workspace.",
    true,
  ],
  [
    UserRound,
    "Your own account",
    "Profile, signed-in devices and notifications.",
    true,
  ],
  [
    Upload,
    "Upload and delete files",
    "Add PDF, DOCX, PPTX, MD and TXT, or remove them.",
    false,
  ],
  [
    MailPlus,
    "Invite people",
    "Invite by email, then resend or revoke invites.",
    false,
  ],
  [
    AtSign,
    "See member emails",
    "Contact details stay with the people who run it.",
    false,
  ],
  [
    PenLine,
    "Name, link and image",
    "Rename the workspace, change its link and logo.",
    false,
  ],
  [Lock, "Lock or delete", "Lock the workspace, or delete it for good.", false],
] as const;

const ROLES: [Role, string][] = [
  ["admin", "Admin"],
  ["member", "Member"],
];

export function RolesExplorer() {
  const [role, setRole] = useState<Role>("member");
  const allowed = CAPABILITIES.filter(
    ([, , , member]) => role === "admin" || member,
  ).length;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex w-fit rounded-xl bg-white/[0.06] p-1">
          {ROLES.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={role === value}
              onClick={() => setRole(value)}
              className="relative rounded-lg px-5 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-glow/50 focus-visible:outline-none aria-[pressed=false]:text-muted-foreground aria-[pressed=false]:hover:text-foreground"
            >
              {role === value && (
                <motion.span
                  layoutId="role-pill"
                  className="absolute inset-0 rounded-lg bg-white/[0.12]"
                  transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
                />
              )}
              <span className="relative">{label}</span>
            </button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          <span className="font-mono text-foreground">{allowed}</span> of{" "}
          {CAPABILITIES.length} for {role === "admin" ? "admins" : "members"}
        </p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {CAPABILITIES.map(([Icon, title, copy, member]) => {
          const on = role === "admin" || member;
          return (
            <li
              key={title}
              className={`group flex min-h-[200px] flex-col rounded-2xl bg-card p-5 ring-1 transition-all duration-300 hover:bg-white/[0.045] ${on ? "ring-white/[0.08]" : "ring-white/[0.04]"}`}
            >
              <span
                className={`flex size-10 items-center justify-center rounded-lg transition-colors duration-300 ${on ? "bg-glow/15 text-glow" : "bg-white/[0.05] text-muted-foreground/60"}`}
              >
                <Icon className="size-[18px]" strokeWidth={1.5} />
              </span>
              <h3
                className={`mt-6 text-[15px] font-medium transition-colors duration-300 ${on ? "" : "text-muted-foreground"}`}
              >
                {title}
              </h3>
              <p
                className={`mt-1.5 text-[13px] leading-relaxed transition-colors duration-300 ${on ? "text-muted-foreground" : "text-muted-foreground/50"}`}
              >
                {copy}
              </p>
              <p className="mt-auto flex items-center gap-1.5 pt-5 text-xs">
                {on ? (
                  <>
                    <Check className="size-3.5 text-glow" strokeWidth={2} />
                    <span>Included</span>
                  </>
                ) : (
                  <>
                    <Lock
                      className="size-3.5 text-muted-foreground/60"
                      strokeWidth={1.5}
                    />
                    <span className="text-muted-foreground/70">Admin only</span>
                  </>
                )}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
