"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const LENGTH = 6;

/* @info - Six one-digit boxes that behave like one field: typing moves on,
   Backspace moves back, arrows move, and pasting a whole code (or the phone's
   one-time-code autofill into the first box) fills every box. */
export function OtpInput({
  value,
  onChange,
  onComplete,
  invalid,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (code: string) => void;
  invalid?: boolean;
  disabled?: boolean;
}) {
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: LENGTH }, (_, i) => value[i] ?? "");

  const focus = (i: number) =>
    boxes.current[Math.max(0, Math.min(LENGTH - 1, i))]?.focus();

  /* Start in the first box, and go back there when the code is cleared
     (for example after a wrong code). */
  useEffect(() => {
    if (!value) boxes.current[0]?.focus();
  }, [value]);

  const commit = (next: string) => {
    const clean = next.replace(/\D/g, "").slice(0, LENGTH);
    onChange(clean);
    if (clean.length === LENGTH) onComplete?.(clean);
  };

  /* Puts typed or pasted digits in from box i onwards. */
  const fillFrom = (i: number, text: string) => {
    const incoming = text.replace(/\D/g, "");
    if (!incoming) return;
    const chars = digits.slice();
    for (let k = 0; k < incoming.length && i + k < LENGTH; k++) {
      chars[i + k] = incoming[k] ?? "";
    }
    commit(chars.join(""));
    focus(i + incoming.length);
  };

  return (
    <fieldset
      className="flex justify-between gap-2"
      aria-label="6-digit code"
      disabled={disabled}
    >
      {digits.map((digit, i) => (
        <input
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed six positions
          key={i}
          ref={(el) => {
            boxes.current[i] = el;
          }}
          value={digit}
          /* Named so password managers and form tools can see the field. */
          name={i === 0 ? "code" : `code-${i + 1}`}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={i === 0 ? LENGTH : 1}
          aria-label={`Digit ${i + 1} of ${LENGTH}`}
          aria-invalid={invalid || undefined}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            const typed = event.target.value;
            if (typed === "") {
              const chars = digits.slice();
              chars[i] = "";
              commit(chars.join(""));
              return;
            }
            fillFrom(i, typed.length > 1 ? typed : typed.slice(-1));
          }}
          onPaste={(event) => {
            event.preventDefault();
            fillFrom(i, event.clipboardData.getData("text"));
          }}
          onKeyDown={(event) => {
            if (event.key === "Backspace" && !digit && i > 0) {
              event.preventDefault();
              const chars = digits.slice();
              chars[i - 1] = "";
              commit(chars.join(""));
              focus(i - 1);
            } else if (event.key === "ArrowLeft") {
              event.preventDefault();
              focus(i - 1);
            } else if (event.key === "ArrowRight") {
              event.preventDefault();
              focus(i + 1);
            }
          }}
          className={cn(
            "h-14 w-full min-w-0 rounded-xl bg-foreground/[0.025] text-center font-mono text-xl tabular-nums ring-1 ring-foreground/[0.09] ring-inset transition-shadow outline-none hover:ring-foreground/20 focus-visible:ring-2 focus-visible:ring-glow/70 disabled:opacity-50",
            invalid && "ring-destructive/60",
          )}
        />
      ))}
    </fieldset>
  );
}
