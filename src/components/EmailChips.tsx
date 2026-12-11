"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { isEmail } from "@/features/auth/validation";
import { cn } from "@/lib/utils";

export function EmailChips({
  emails,
  onChange,
  label = "Email addresses",
  placeholder = "name@example.com",
}: {
  emails: string[];
  onChange: (emails: string[]) => void;
  label?: string;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  const commit = (raw: string) => {
    const value = raw.trim().replace(/,$/, "");
    if (!value) return;
    if (!isEmail(value)) {
      setError("That email does not look right.");
      return;
    }
    if (emails.includes(value.toLowerCase())) {
      setError("Already added.");
      setDraft("");
      return;
    }
    onChange([...emails, value.toLowerCase()]);
    setDraft("");
    setError(null);
  };

  return (
    <div className="space-y-2">
      <label
        htmlFor="email-chips"
        className="text-[13px] font-medium leading-none"
      >
        {label}
      </label>
      <div
        className={cn(
          "flex min-h-9 w-full flex-wrap items-center gap-1.5 rounded-lg bg-muted px-2 py-1.5 focus-within:ring-2 focus-within:ring-glow/30",
          error && "ring-1 ring-destructive/50",
        )}
      >
        {emails.map((email) => (
          <span
            key={email}
            className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-xs text-foreground"
          >
            {email}
            <button
              type="button"
              aria-label={`Remove ${email}`}
              onClick={() => onChange(emails.filter((item) => item !== email))}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </span>
        ))}
        <Input
          id="email-chips"
          name="email-chips"
          value={draft}
          placeholder={placeholder}
          aria-invalid={Boolean(error) || undefined}
          onChange={(event) => {
            setDraft(event.target.value);
            setError(null);
          }}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" ||
              event.key === "," ||
              event.key === " "
            ) {
              event.preventDefault();
              commit(draft);
            }
            if (event.key === "Backspace" && !draft && emails.length > 0) {
              onChange(emails.slice(0, -1));
            }
          }}
          onBlur={() => commit(draft)}
          className="h-6 flex-1 border-0 bg-transparent px-1 py-0 shadow-none focus-visible:ring-0"
        />
      </div>
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Press Enter after each address.
        </p>
      )}
    </div>
  );
}
