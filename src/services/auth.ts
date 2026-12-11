import { api, setAccessToken } from "@/lib/api-client";
import type { User } from "@/types";

export interface SignUpInput {
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  password: string;
}

export interface SignInInput {
  /** an email or a username */
  email: string;
  password: string;
}

type AuthResult = { user: User; accessToken: string };

export async function startSignup(input: SignUpInput): Promise<string> {
  return (await api.post<{ message: string }>("/auth/signup", input)).message;
}

/* The account exists only after this call: the emailed code is the proof. */
export async function verifySignup(input: {
  email: string;
  code: string;
}): Promise<User> {
  const { user, accessToken } = await api.post<AuthResult>(
    "/auth/signup/verify",
    input,
  );
  setAccessToken(accessToken);
  return user;
}

export async function signIn(input: SignInInput): Promise<User> {
  const { user, accessToken } = await api.post<AuthResult>("/auth/login", {
    identifier: input.email,
    password: input.password,
  });
  setAccessToken(accessToken);
  return user;
}

/* Finishes onboarding once (the server keeps the first answer). */
export async function completeOnboarding(
  purpose: "study" | "teach" | "team",
): Promise<User> {
  return (await api.post<{ user: User }>("/auth/onboarding", { purpose })).user;
}

/* Confirms the session is still alive (refreshing it from the cookie if the
   in-memory token is gone, e.g. after a reload). */
export async function getMe(): Promise<User> {
  const { user } = await api.get<{ user: User }>("/auth/me");
  return user;
}

export async function signOut(): Promise<void> {
  try {
    await api.post("/auth/logout");
  } finally {
    setAccessToken(null);
  }
}

/* Forgot password: email -> 6-digit code -> new password. The first call
   answers the same whether or not the account exists. */
export async function requestPasswordReset(email: string): Promise<string> {
  return (
    await api.post<{ message: string }>("/auth/forgot-password", { email })
  ).message;
}

export async function verifyResetCode(
  email: string,
  code: string,
): Promise<string> {
  return (
    await api.post<{ resetToken: string }>("/auth/verify-reset-code", {
      email,
      code,
    })
  ).resetToken;
}

export async function resetPassword(
  resetToken: string,
  password: string,
): Promise<void> {
  await api.post("/auth/reset-password", { resetToken, password });
  setAccessToken(null);
}
