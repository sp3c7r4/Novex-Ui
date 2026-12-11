"use client";

import { Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { postAuthPath, safeRedirect } from "@/lib/onboarding";
import { startSession } from "@/services/account";
import { startSignup, verifySignup } from "@/services/auth";
import { useAppStore } from "@/store/useAppStore";
import { AuthModeTabs } from "./AuthModeTabs";
import { AuthShell } from "./AuthShell";
import { FormField, PasswordInput } from "./FormField";
import { OAuthSection } from "./OAuthSection";
import { OtpInput } from "./OtpInput";
import { type FieldErrors, validateSignUp } from "./validation";

export function SignUpPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = safeRedirect(searchParams.get("redirect"));
  const { user, setUser, setSessionId } = useAppStore();

  const [values, setValues] = useState({
    firstName: "",
    lastName: "",
    email: "",
    username: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  /* Step two: the code from the email. No account exists until it is right. */
  const [step, setStep] = useState<"form" | "code">("form");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [codeSent, setCodeSent] = useState<string | null>(null);

  useEffect(() => {
    if (user) router.replace(postAuthPath(user, redirect));
  }, [user, redirect, router]);

  const update = (field: keyof typeof values) => (value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors = validateSignUp(values);
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    try {
      setCodeSent(await startSignup(values));
      setCode("");
      setCodeError(null);
      setStep("code");
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not send the code.",
      );
    } finally {
      setLoading(false);
    }
  };

  const confirmCode = async (value: string) => {
    if (value.length !== 6 || loading) return;
    setLoading(true);
    setCodeError(null);
    try {
      const created = await verifySignup({ email: values.email, code: value });
      setSessionId(await startSession(created));
      setUser(created);
      router.replace(postAuthPath(created, redirect));
    } catch (error) {
      setCodeError(
        error instanceof Error ? error.message : "That code did not work.",
      );
      setCode("");
    } finally {
      setLoading(false);
    }
  };

  if (step === "code") {
    return (
      <AuthShell
        title="Confirm your email"
        subtitle={codeSent ?? "Enter the 6-digit code we emailed you."}
        tabs={null}
      >
        <div className="space-y-5">
          <OtpInput
            value={code}
            onChange={setCode}
            onComplete={confirmCode}
            invalid={Boolean(codeError)}
            disabled={loading}
          />

          {codeError && (
            <p
              role="alert"
              className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {codeError}
            </p>
          )}

          <Button
            type="button"
            onClick={() => confirmCode(code)}
            disabled={loading || code.length !== 6}
            className="h-10 w-full"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Confirming…" : "Confirm and create account"}
          </Button>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <button
              type="button"
              className="underline-offset-4 hover:underline"
              onClick={() => {
                setStep("form");
                setCode("");
                setCodeError(null);
              }}
            >
              Use a different email
            </button>
            <button
              type="button"
              className="underline-offset-4 hover:underline disabled:opacity-50"
              disabled={loading}
              onClick={async () => {
                setCodeError(null);
                try {
                  setCodeSent(await startSignup(values));
                  setCode("");
                } catch (error) {
                  setCodeError(
                    error instanceof Error
                      ? error.message
                      : "Could not send a new code.",
                  );
                }
              }}
            >
              Send a new code
            </button>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start a workspace, invite your people, and chat with their files."
      tabs={<AuthModeTabs mode="signup" redirect={redirect} />}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <FormField id="firstName" label="First name" error={errors.firstName}>
            <Input
              id="firstName"
              name="firstName"
              value={values.firstName}
              autoComplete="given-name"
              aria-invalid={Boolean(errors.firstName) || undefined}
              onChange={(event) => update("firstName")(event.target.value)}
            />
          </FormField>
          <FormField id="lastName" label="Last name" error={errors.lastName}>
            <Input
              id="lastName"
              name="lastName"
              value={values.lastName}
              autoComplete="family-name"
              aria-invalid={Boolean(errors.lastName) || undefined}
              onChange={(event) => update("lastName")(event.target.value)}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-2 items-start gap-4">
          <FormField id="email" label="Email" error={errors.email}>
            <Input
              id="email"
              name="email"
              type="email"
              value={values.email}
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email) || undefined}
              onChange={(event) => update("email")(event.target.value)}
            />
          </FormField>

          <FormField id="username" label="Username" error={errors.username}>
            <Input
              id="username"
              name="username"
              value={values.username}
              autoComplete="username"
              placeholder="ada"
              aria-invalid={Boolean(errors.username) || undefined}
              onChange={(event) => update("username")(event.target.value)}
            />
          </FormField>
        </div>

        <FormField id="password" label="Password" error={errors.password}>
          <PasswordInput
            id="password"
            value={values.password}
            onChange={update("password")}
            autoComplete="new-password"
            invalid={Boolean(errors.password)}
          />
        </FormField>

        <FormField
          id="confirmPassword"
          label="Confirm password"
          error={errors.confirmPassword}
        >
          <PasswordInput
            id="confirmPassword"
            value={values.confirmPassword}
            onChange={update("confirmPassword")}
            autoComplete="new-password"
            invalid={Boolean(errors.confirmPassword)}
          />
        </FormField>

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
          {loading ? "Sending code…" : "Email me a code"}
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          We email a 6-digit code. Your account is created once you enter it.
        </p>
      </form>

      <OAuthSection mode="signup" />
    </AuthShell>
  );
}
