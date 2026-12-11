import type { User } from "@/types";

/* @info - Where a person goes after signing in or up. A brand-new account
   (onboarded === false) always sees the onboarding page first, carrying the
   place they were heading so it can send them there afterwards. Older saved
   sessions have no flag, so only an explicit false counts. */

export const DEFAULT_REDIRECT = "/dashboard";
export const WELCOME_FLAG = "novex.welcome";

/* Only paths on this site: never "//host" or "https://host". */
export function safeRedirect(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//"))
    return DEFAULT_REDIRECT;
  return value;
}

export function postAuthPath(user: User, redirect: string): string {
  const target = safeRedirect(redirect);
  if (user.onboarded !== false) return target;
  return target === DEFAULT_REDIRECT
    ? "/onboarding"
    : `/onboarding?redirect=${encodeURIComponent(target)}`;
}
