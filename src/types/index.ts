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
}

export interface AuthSession {
  user: User;
}
export * from "./account";
