"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { EmailChips } from "@/components/EmailChips";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isValidSlug, slugify } from "@/lib/slug";
import { createWorkspace, isSlugAvailable } from "@/services/workspaces";
import { useAppStore } from "@/store/useAppStore";

type Step = "details" | "invite";
type SlugState = "idle" | "checking" | "available" | "taken" | "invalid";

const STEPS: { key: Step; label: string }[] = [
  { key: "details", label: "Name" },
  { key: "invite", label: "Invite people" },
];

export function CreateWorkspaceModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const user = useAppStore((state) => state.user);

  const [step, setStep] = useState<Step>("details");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugState, setSlugState] = useState<SlugState>("idle");
  const [emails, setEmails] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  const reset = () => {
    setStep("details");
    setName("");
    setSlug("");
    setSlugTouched(false);
    setSlugState("idle");
    setEmails([]);
    setNameError(null);
  };

  // Auto slug from the name until the user edits the slug themselves.
  useEffect(() => {
    if (!slugTouched) setSlug(slugify(name));
  }, [name, slugTouched]);

  // Debounced uniqueness check.
  useEffect(() => {
    if (!slug) {
      setSlugState("idle");
      return;
    }
    if (!isValidSlug(slug)) {
      setSlugState("invalid");
      return;
    }
    setSlugState("checking");
    let cancelled = false;
    const timer = setTimeout(async () => {
      const free = await isSlugAvailable(slug);
      if (!cancelled) setSlugState(free ? "available" : "taken");
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [slug]);

  const handleClose = (next: boolean) => {
    if (!next && submitting) return;
    if (!next) reset();
    onOpenChange(next);
  };

  const goToInvite = () => {
    if (!name.trim()) {
      setNameError("Give your workspace a name.");
      return;
    }
    if (slugState === "taken" || slugState === "invalid" || !slug) {
      setNameError("Pick a workspace link that is available.");
      return;
    }
    setNameError(null);
    setStep("invite");
  };

  const finish = async () => {
    if (!user) return;
    setSubmitting(true);
    try {
      const workspace = await createWorkspace(
        { name, slug, inviteEmails: emails },
        user,
      );
      toast.success(
        emails.length > 0
          ? `${workspace.name} created, ${emails.length} invite${emails.length === 1 ? "" : "s"} sent.`
          : `${workspace.name} created.`,
      );
      reset();
      onOpenChange(false);
      router.push(`/w/${workspace.slug}`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not create the workspace.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const currentIndex = STEPS.findIndex((item) => item.key === step);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[560px]">
        <div className="flex items-center gap-1 border-b border-border/40 px-6 pb-4 pt-6">
          {STEPS.map((item, index) => (
            <div key={item.key} className="flex items-center gap-1">
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium transition-colors ${
                  index <= currentIndex
                    ? "bg-foreground text-background"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {index + 1}
              </div>
              <span
                className={`text-xs font-medium ${
                  index <= currentIndex
                    ? "text-foreground"
                    : "text-muted-foreground"
                }`}
              >
                {item.label}
              </span>
              {index < STEPS.length - 1 && (
                <div className="mx-2 h-px w-8 bg-border" />
              )}
            </div>
          ))}
        </div>

        <div className="px-6 py-5">
          <AnimatePresence mode="wait">
            {step === "details" ? (
              <motion.div
                key="details"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.18 }}
              >
                <DialogHeader className="mb-5">
                  <DialogTitle className="text-base">New workspace</DialogTitle>
                  <DialogDescription className="text-[13px]">
                    Files you upload here become the only source the assistant
                    answers from.
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="ws-name" className="text-[13px]">
                      Workspace name
                    </Label>
                    <Input
                      id="ws-name"
                      name="ws-name"
                      value={name}
                      autoFocus
                      placeholder="Biology 101"
                      aria-invalid={Boolean(nameError) || undefined}
                      onChange={(event) => {
                        setName(event.target.value);
                        setNameError(null);
                      }}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="ws-slug" className="text-[13px]">
                      Workspace link
                    </Label>
                    <div className="flex items-center rounded-lg bg-muted pl-3 text-sm focus-within:ring-2 focus-within:ring-glow/30">
                      <span className="shrink-0 select-none whitespace-nowrap text-muted-foreground">
                        /w/
                      </span>
                      <Input
                        id="ws-slug"
                        name="ws-slug"
                        value={slug}
                        onChange={(event) => {
                          setSlugTouched(true);
                          setSlug(slugify(event.target.value));
                          setNameError(null);
                        }}
                        className="border-0 bg-transparent shadow-none focus-visible:ring-0"
                      />
                      <div className="pr-2">
                        {slugState === "checking" && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                        )}
                        {slugState === "available" && (
                          <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                        )}
                      </div>
                    </div>
                    <p
                      className={`text-xs ${
                        slugState === "taken" || slugState === "invalid"
                          ? "text-destructive"
                          : "text-muted-foreground"
                      }`}
                    >
                      {slugState === "taken"
                        ? "That link is already taken."
                        : slugState === "invalid"
                          ? "Use 2 or more characters: letters, numbers, dashes."
                          : slugState === "available"
                            ? "Available."
                            : "Lowercase letters, numbers and dashes."}
                    </p>
                  </div>

                  {nameError && (
                    <p className="text-xs text-destructive" role="alert">
                      {nameError}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleClose(false)}
                  >
                    Cancel
                  </Button>
                  <Button size="sm" onClick={goToInvite}>
                    Continue
                  </Button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="invite"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.18 }}
              >
                <DialogHeader className="mb-5">
                  <DialogTitle className="text-base">Invite people</DialogTitle>
                  <DialogDescription className="text-[13px]">
                    They will join as members and can chat with the workspace
                    files you upload.
                  </DialogDescription>
                </DialogHeader>

                <EmailChips emails={emails} onChange={setEmails} />

                <div className="mt-6 flex justify-between gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setStep("details")}
                    disabled={submitting}
                  >
                    Back
                  </Button>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={finish}
                      disabled={submitting}
                    >
                      Skip
                    </Button>
                    <Button size="sm" onClick={finish} disabled={submitting}>
                      {submitting && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      {submitting ? "Creating…" : "Create workspace"}
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
}
