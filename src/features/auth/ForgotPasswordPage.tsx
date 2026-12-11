"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api-client";
import { resetFlow } from "@/lib/reset-flow";
import {
  requestPasswordReset,
  resetPassword,
  verifyResetCode,
} from "@/services/auth";
import { AuthShell } from "./AuthShell";
import { FormField, PasswordInput } from "./FormField";
import { OtpInput } from "./OtpInput";
import { isEmail } from "./validation";

const linkClass =
  "rounded transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const messageOf = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive"
    >
      {message}
    </p>
  );
}

/* Step 1: /forgot-password. Sends the code, then opens the code page. */
export function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState(resetFlow.getEmail() ?? "");
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(null);
    setFormError(null);
    if (!isEmail(email)) {
      setError("Enter a valid email address");
      return;
    }
    setLoading(true);
    try {
      await requestPasswordReset(email.trim());
      resetFlow.setEmail(email.trim().toLowerCase());
      router.push("/forgot-password/verify");
    } catch (err) {
      if (err instanceof ApiError && err.fields.email)
        setError(err.fields.email);
      else setFormError(messageOf(err, "Could not send the code."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your email and we will send you a 6-digit code."
      tabs={null}
    >
      <form
        noValidate
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <FormField id="email" label="Email" error={error}>
          <Input
            id="email"
            name="email"
            type="email"
            value={email}
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(error) || undefined}
            onChange={(event) => setEmail(event.target.value)}
          />
        </FormField>
        <FormError message={formError} />
        <Button type="submit" disabled={loading} className="mt-1 h-10 w-full">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Sending code…" : "Send code"}
        </Button>
      </form>
      <p className="mt-5 text-[13px] text-muted-foreground">
        <Link href="/signin" className={linkClass}>
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}

/* Step 2: /forgot-password/verify. Six boxes; the code is checked here, and
   only a correct code moves on to the new-password page. */
export function VerifyResetCodePage() {
  const router = useRouter();
  const [email] = useState(resetFlow.getEmail());
  const [code, setCode] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!email) router.replace("/forgot-password");
  }, [email, router]);

  const verify = async (value = code) => {
    if (!email || loading) return;
    setFormError(null);
    if (!/^\d{6}$/.test(value)) {
      setFormError("Enter all 6 digits.");
      return;
    }
    setLoading(true);
    try {
      resetFlow.setToken(await verifyResetCode(email, value));
      router.push("/forgot-password/new");
    } catch (err) {
      setFormError(messageOf(err, "Could not check the code."));
      setCode("");
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    if (!email) return;
    setResending(true);
    setFormError(null);
    try {
      await requestPasswordReset(email);
      setCode("");
      toast.success("We sent a new code. The old one no longer works.");
    } catch (err) {
      setFormError(messageOf(err, "Could not send a new code."));
    } finally {
      setResending(false);
    }
  };

  if (!email) return null;

  return (
    <AuthShell
      title="Check your email"
      subtitle={`If ${email} has an account, we sent it a 6-digit code. It expires in 15 minutes.`}
      tabs={null}
    >
      <form
        noValidate
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void verify();
        }}
      >
        <OtpInput
          value={code}
          onChange={setCode}
          onComplete={(full) => void verify(full)}
          invalid={Boolean(formError)}
          disabled={loading}
        />
        <FormError message={formError} />
        <Button type="submit" disabled={loading} className="h-10 w-full">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Checking…" : "Verify code"}
        </Button>
      </form>
      <div className="mt-5 flex items-center justify-between text-[13px] text-muted-foreground">
        <button
          type="button"
          onClick={() => void resend()}
          disabled={resending}
          className={linkClass}
        >
          {resending ? "Sending…" : "Send a new code"}
        </button>
        <Link href="/forgot-password" className={linkClass}>
          Use a different email
        </Link>
      </div>
    </AuthShell>
  );
}

/* Step 3: /forgot-password/new. Needs the token the code page earned. */
export function NewPasswordPage() {
  const router = useRouter();
  const [token] = useState(resetFlow.getToken());
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>(
    {},
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) router.replace("/forgot-password");
  }, [token, router]);

  const submit = async () => {
    if (!token) return;
    setFormError(null);
    const next: typeof errors = {};
    if (password.length < 8) next.password = "At least 8 characters";
    if (confirm !== password) next.confirm = "Passwords do not match";
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setLoading(true);
    try {
      await resetPassword(token, password);
      resetFlow.clear();
      toast.success("Password changed. Sign in with your new password.");
      router.replace("/signin");
    } catch (err) {
      if (err instanceof ApiError && err.fields.password)
        setErrors({ password: err.fields.password });
      else setFormError(messageOf(err, "Could not change the password."));
    } finally {
      setLoading(false);
    }
  };

  if (!token) return null;

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="You will be signed out on every device, then you can sign in with it."
      tabs={null}
    >
      <form
        noValidate
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <FormField id="password" label="New password" error={errors.password}>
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
        <FormError message={formError} />
        <Button type="submit" disabled={loading} className="mt-1 h-10 w-full">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Saving…" : "Set new password"}
        </Button>
      </form>
    </AuthShell>
  );
}
