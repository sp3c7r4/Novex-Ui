"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { postAuthPath, safeRedirect } from "@/lib/onboarding";
import { startSession } from "@/services/account";
import { signIn } from "@/services/auth";
import { useAppStore } from "@/store/useAppStore";
import { AuthModeTabs } from "./AuthModeTabs";
import { AuthShell } from "./AuthShell";
import { FormField, PasswordInput } from "./FormField";
import { OAuthSection } from "./OAuthSection";
import { type FieldErrors, validateSignIn } from "./validation";

export function SignInPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = safeRedirect(searchParams.get("redirect"));
  const { user, setUser, setSessionId } = useAppStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) router.replace(postAuthPath(user, redirect));
  }, [user, redirect, router]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors = validateSignIn({ email, password });
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    try {
      const signedIn = await signIn({ email, password });
      setSessionId(await startSession(signedIn));
      setUser(signedIn);
      router.replace(postAuthPath(signedIn, redirect));
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not sign you in.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to keep working through your workspaces."
      tabs={<AuthModeTabs mode="login" redirect={redirect} />}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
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

        <FormField id="password" label="Password" error={errors.password}>
          <PasswordInput
            id="password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            invalid={Boolean(errors.password)}
          />
        </FormField>
        <div className="-mt-2 flex justify-end">
          <Link
            href="/forgot-password"
            className="rounded text-[13px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Forgot password?
          </Link>
        </div>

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
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <OAuthSection mode="login" />
    </AuthShell>
  );
}
