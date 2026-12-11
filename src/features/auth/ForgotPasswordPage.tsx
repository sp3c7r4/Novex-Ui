"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api-client";
import {
  requestPasswordReset,
  resetPassword,
  verifyResetCode,
} from "@/services/auth";
import { AuthShell } from "./AuthShell";
import { FormField, PasswordInput } from "./FormField";
import { isEmail } from "./validation";

type Errors = Partial<
  Record<"email" | "code" | "password" | "confirm", string>
>;

/* @info - Two steps on one page: the email, then the 6-digit code with the new
   password. The code is checked first (it returns a short-lived reset token),
   then the password is set; the server signs the account out everywhere. */
export function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fail = (error: unknown) => {
    if (error instanceof ApiError && Object.keys(error.fields).length > 0) {
      setErrors(error.fields as Errors);
      return;
    }
    setFormError(
      error instanceof Error ? error.message : "Something went wrong.",
    );
  };

  const sendCode = async () => {
    setErrors({});
    setFormError(null);
    if (!isEmail(email)) {
      setErrors({ email: "Enter a valid email address" });
      return;
    }
    setLoading(true);
    try {
      setNotice(await requestPasswordReset(email.trim()));
      setStep("code");
    } catch (error) {
      fail(error);
    } finally {
      setLoading(false);
    }
  };

  const finish = async () => {
    setErrors({});
    setFormError(null);
    const next: Errors = {};
    if (!/^\d{6}$/.test(code.trim())) next.code = "Enter the 6-digit code";
    if (password.length < 8) next.password = "At least 8 characters";
    if (confirm !== password) next.confirm = "Passwords do not match";
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }
    setLoading(true);
    try {
      const token = await verifyResetCode(email.trim(), code.trim());
      await resetPassword(token, password);
      toast.success("Password changed. Sign in with your new password.");
      router.replace("/signin");
    } catch (error) {
      fail(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle={
        step === "email"
          ? "Enter your email and we will send you a 6-digit code."
          : `Enter the code we sent to ${email.trim()}.`
      }
      tabs={null}
    >
      <form
        noValidate
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void (step === "email" ? sendCode() : finish());
        }}
      >
        {step === "email" ? (
          <FormField id="email" label="Email" error={errors.email}>
            <Input
              id="email"
              name="email"
              type="email"
              value={email}
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email) || undefined}
              onChange={(event) => setEmail(event.target.value)}
            />
          </FormField>
        ) : (
          <>
            {notice && (
              <p className="rounded-lg bg-foreground/[0.04] px-3 py-2 text-xs leading-5 text-muted-foreground">
                {notice}
              </p>
            )}
            <FormField id="code" label="6-digit code" error={errors.code}>
              <Input
                id="code"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="123456"
                value={code}
                aria-invalid={Boolean(errors.code) || undefined}
                onChange={(event) =>
                  setCode(event.target.value.replace(/\D/g, ""))
                }
                className="tracking-[0.4em]"
              />
            </FormField>
            <FormField
              id="password"
              label="New password"
              error={errors.password}
            >
              <PasswordInput
                id="password"
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
                invalid={Boolean(errors.password)}
              />
            </FormField>
            <FormField
              id="confirm"
              label="Confirm new password"
              error={errors.confirm}
            >
              <PasswordInput
                id="confirm"
                value={confirm}
                onChange={setConfirm}
                autoComplete="new-password"
                invalid={Boolean(errors.confirm)}
              />
            </FormField>
          </>
        )}

        {formError && (
          <p
            role="alert"
            className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {formError}
          </p>
        )}

        <Button type="submit" disabled={loading} className="mt-1 h-10 w-full">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {step === "email"
            ? loading
              ? "Sending code…"
              : "Send code"
            : loading
              ? "Saving…"
              : "Set new password"}
        </Button>
      </form>

      <div className="mt-5 flex items-center justify-between text-[13px] text-muted-foreground">
        {step === "code" ? (
          <>
            <button
              type="button"
              className="rounded hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => void sendCode()}
              disabled={loading}
            >
              Send a new code
            </button>
            <button
              type="button"
              className="rounded hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => {
                setStep("email");
                setCode("");
                setErrors({});
                setFormError(null);
              }}
            >
              Use a different email
            </button>
          </>
        ) : (
          <Link
            href="/signin"
            className="rounded hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Back to sign in
          </Link>
        )}
      </div>
    </AuthShell>
  );
}
