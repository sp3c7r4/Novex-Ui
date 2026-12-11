export * from "./chat";
export * from "./workspace";

// Standard API response envelope
export interface ApiResponse<T = unknown> {
  timestamp: string;
  status: number;
  success: boolean;
  data: T;
}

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
