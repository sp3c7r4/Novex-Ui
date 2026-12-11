export * from "./api";
export * from "./chat";
export * from "./workspace";

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  createdAt: string;
  /* false until the onboarding page is finished; undefined on older saved sessions */
  onboarded?: boolean;
  purpose?: "study" | "teach" | "team";
}

export interface AuthSession {
  user: User;
}
export * from "./account";
