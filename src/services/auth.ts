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

export async function signUp(input: SignUpInput): Promise<User> {
  const { user, accessToken } = await api.post<AuthResult>(
    "/auth/signup",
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
