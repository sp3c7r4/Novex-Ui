"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Check,
  Loader2,
  type LucideIcon,
  Presentation,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/features/auth/FormField";
import { DEFAULT_REDIRECT, safeRedirect, WELCOME_FLAG } from "@/lib/onboarding";
import { slugify } from "@/lib/slug";
import { cn } from "@/lib/utils";
import { completeOnboarding } from "@/services/auth";
import { createWorkspace, isSlugAvailable } from "@/services/workspaces";
import { useAppStore } from "@/store/useAppStore";

type Purpose = "study" | "teach" | "team";

const CHOICES: {
  value: Purpose;
  title: string;
  hint: string;
  Icon: LucideIcon;
}[] = [
  {
    value: "study",
    title: "Study from my notes",
    hint: "Upload my slides and readings, then ask questions.",
    Icon: BookOpen,
  },
  {
    value: "teach",
    title: "Run a course or programme",
    hint: "Share material with students and mentees.",
    Icon: Presentation,
  },
  {
    value: "team",
    title: "Work with a team",
    hint: "One place for the files everyone needs answers from.",
    Icon: Users,
  },
];

/* A free slug for a workspace name: the name, then the name with a short suffix. */
async function freeSlug(name: string): Promise<string> {
  const base = slugify(name) || "workspace";
  if (await isSlugAvailable(base)) return base;
  for (let i = 0; i < 5; i++) {
    const candidate = `${base.slice(0, 40)}-${Math.random().toString(36).slice(2, 6)}`;
    if (await isSlugAvailable(candidate)) return candidate;
  }
  return `${base.slice(0, 36)}-${Date.now().toString(36)}`;
}

/* @info - Shown once, right after a first sign-up (and to anyone who left it
   unfinished). Step 1 asks what they came to do; step 2 offers a first
   workspace (skipped when they arrived from an invite link). Finishing tells
   the server, then lands them where they were going with a one-time welcome. */
export function OnboardingPage() {
  const router = useRouter();
  const params = useSearchParams();
  const redirect = safeRedirect(params.get("redirect"));
  const fromInvite = redirect !== DEFAULT_REDIRECT;
  const { user, setUser } = useAppStore();

  const [ready, setReady] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [purpose, setPurpose] = useState<Purpose | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => setReady(true), []);
  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/signin?redirect=%2Fonboarding");
    else if (user.onboarded !== false) router.replace(redirect);
  }, [ready, user, redirect, router]);

  const finish = async (workspaceName?: string) => {
    if (!purpose || saving) return;
    setSaving(true);
    setError(null);
    try {
      setUser(await completeOnboarding(purpose));
      sessionStorage.setItem(WELCOME_FLAG, "1");
      const trimmed = workspaceName?.trim();
      if (trimmed) {
        const workspace = await createWorkspace(
          { name: trimmed, slug: await freeSlug(trimmed), inviteEmails: [] },
          user as NonNullable<typeof user>,
        );
        router.replace(`/w/${workspace.slug}`);
      } else {
        router.replace(redirect);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Try again.",
      );
      setSaving(false);
    }
  };

  if (!ready || !user || user.onboarded !== false) {
    return <div className="min-h-dvh bg-background" />;
  }

  return (
    <div className="flex min-h-dvh flex-col items-center bg-background px-5 py-10">
      <div className="flex w-full max-w-[460px] flex-1 flex-col justify-center">
        <div className="mb-8 flex items-center justify-between">
          <span
            aria-hidden="true"
            className="h-[22px] w-5 bg-foreground"
            style={{
              mask: "url(/brand/novex-mark.svg) center / contain no-repeat",
            }}
          />
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {fromInvite ? "Almost there" : `Step ${step} of 2`}
          </p>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {step === 1 ? (
            <motion.section
              key="purpose"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <h1 className="text-2xl font-semibold tracking-tight">
                Welcome, {user.firstName}. What brings you to Novex?
              </h1>
              <p className="mt-1.5 text-[13px] text-muted-foreground">
                This helps us set things up. You can change how you use it any
                time.
              </p>

              <div className="mt-6 space-y-2.5">
                {CHOICES.map(({ value, title, hint, Icon }) => {
                  const selected = purpose === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setPurpose(value)}
                      className={cn(
                        "flex w-full items-start gap-3.5 rounded-2xl p-4 text-left ring-1 ring-inset transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-glow/70",
                        selected
                          ? "bg-foreground/[0.06] ring-foreground/30"
                          : "bg-foreground/[0.025] ring-foreground/[0.09] hover:ring-foreground/20",
                      )}
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary">
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-medium">
                          {title}
                        </span>
                        <span className="mt-0.5 block text-[13px] text-muted-foreground">
                          {hint}
                        </span>
                      </span>
                      {selected && <Check className="mt-1 size-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {error && (
                <p
                  role="alert"
                  className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive"
                >
                  {error}
                </p>
              )}

              <Button
                className="mt-6 h-10 w-full"
                disabled={!purpose || saving}
                onClick={() => (fromInvite ? void finish() : setStep(2))}
              >
                {saving && <Loader2 className="size-4 animate-spin" />}
                {fromInvite ? (saving ? "Setting up…" : "Finish") : "Continue"}
              </Button>
            </motion.section>
          ) : (
            <motion.section
              key="workspace"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <h1 className="text-2xl font-semibold tracking-tight">
                Start with one workspace
              </h1>
              <p className="mt-1.5 text-[13px] text-muted-foreground">
                A workspace holds a course or project: its files, its people and
                its chats. Joining someone else&apos;s? Skip this and use their
                invite link.
              </p>

              <form
                noValidate
                className="mt-6 space-y-5"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!name.trim()) {
                    setError("Give it a name, or skip for now.");
                    return;
                  }
                  void finish(name);
                }}
              >
                <FormField id="workspace-name" label="Workspace name">
                  <Input
                    id="workspace-name"
                    value={name}
                    maxLength={80}
                    placeholder="Biology 101"
                    autoComplete="off"
                    aria-invalid={Boolean(error) || undefined}
                    onChange={(event) => {
                      setName(event.target.value);
                      setError(null);
                    }}
                  />
                </FormField>

                {error && (
                  <p
                    role="alert"
                    className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive"
                  >
                    {error}
                  </p>
                )}

                <Button type="submit" className="h-10 w-full" disabled={saving}>
                  {saving && <Loader2 className="size-4 animate-spin" />}
                  {saving ? "Setting up…" : "Create workspace"}
                </Button>
              </form>

              <div className="mt-4 flex items-center justify-between text-[13px] text-muted-foreground">
                <button
                  type="button"
                  className="rounded hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => setStep(1)}
                  disabled={saving}
                >
                  Back
                </button>
                <button
                  type="button"
                  className="rounded hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => void finish()}
                  disabled={saving}
                >
                  Skip for now
                </button>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
      <Link href="/" className="sr-only">
        Novex home
      </Link>
    </div>
  );
}
