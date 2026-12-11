"use client";

import { Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { postAuthPath, safeRedirect } from "@/lib/onboarding";
import { startSession } from "@/services/account";
import { signUp } from "@/services/auth";
import { useAppStore } from "@/store/useAppStore";
import { AuthModeTabs } from "./AuthModeTabs";
import { AuthShell } from "./AuthShell";
import { FormField, PasswordInput } from "./FormField";
import { OAuthSection } from "./OAuthSection";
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
      const created = await signUp(values);
      setSessionId(await startSession(created));
      setUser(created);
      router.replace(postAuthPath(created, redirect));
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Could not create your account.",
      );
    } finally {
      setLoading(false);
    }
  };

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
          {loading ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <OAuthSection mode="signup" />
    </AuthShell>
  );
}
