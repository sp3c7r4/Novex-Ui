"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { AuthMode } from "./AuthModeTabs";

/* @info - lucide dropped brand icons; the GitHub mark is inlined so no dep is added. */
function GithubIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 .5C5.73.5.5 5.73.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.55v-2.1c-3.2.7-3.88-1.4-3.88-1.4-.53-1.34-1.3-1.7-1.3-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.2 1.77 1.2 1.04 1.77 2.73 1.26 3.4.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.12 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.69 5.4-5.25 5.69.41.36.78 1.06.78 2.14v3.17c0 .3.2.66.8.55A11.5 11.5 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5Z" />
    </svg>
  );
}

/* @info - Brand colours are fixed, so this icon must not inherit currentColor. */
function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <path
        fill="#4285F4"
        d="M14.9 8.161c0-.476-.039-.954-.121-1.422h-6.64v2.695h3.802a3.24 3.24 0 01-1.407 2.127v1.75h2.269c1.332-1.22 2.097-3.02 2.097-5.15z"
      />
      <path
        fill="#34A853"
        d="M8.14 15c1.898 0 3.499-.62 4.665-1.69l-2.268-1.749c-.631.427-1.446.669-2.395.669-1.836 0-3.393-1.232-3.952-2.888H1.85v1.803A7.044 7.044 0 008.14 15z"
      />
      <path
        fill="#FBBC04"
        d="M4.187 9.342a4.17 4.17 0 010-2.68V4.859H1.849a6.97 6.97 0 000 6.286l2.338-1.803z"
      />
      <path
        fill="#EA4335"
        d="M8.14 3.77a3.837 3.837 0 012.7 1.05l2.01-1.999a6.786 6.786 0 00-4.71-1.82 7.042 7.042 0 00-6.29 3.858L4.186 6.66c.556-1.658 2.116-2.89 3.952-2.89z"
      />
    </svg>
  );
}

const OAUTH_BUTTON =
  "h-10 w-full gap-2 rounded-lg px-3 text-[13px] font-medium";

/* TODO(backend): point these at GET /auth/github/auth and GET /auth/google/auth,
   keeping the redirect parameter through the OAuth round trip. */
export function OAuthSection({ mode }: { mode: AuthMode }) {
  void mode;

  return (
    <div className="mt-6">
      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-border/60" />
        <span className="text-xs uppercase tracking-wider text-muted-foreground">
          or continue with
        </span>
        <div className="h-px flex-1 bg-border/60" />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="secondary"
          size="lg"
          onClick={() => toast.info("GitHub sign-in is not connected yet.")}
          className={OAUTH_BUTTON}
        >
          <GithubIcon className="h-[18px] w-[18px]" />
          GitHub
        </Button>

        <Button
          type="button"
          variant="secondary"
          size="lg"
          onClick={() => toast.info("Google sign-in is not connected yet.")}
          className={OAUTH_BUTTON}
        >
          <GoogleIcon className="h-[18px] w-[18px]" />
          Google
        </Button>
      </div>
    </div>
  );
}
