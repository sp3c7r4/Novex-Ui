import type { User } from "@/types";
import { newId, readDb, timestamp, wait, writeDb } from "./mock-db";

/* TODO(backend): replace each body with a call through the API client:
   POST /auth/signup, POST /auth/signin, POST /auth/signout. */

export interface SignUpInput {
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  password: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

function stripPassword(user: User & { password: string }): User {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    username: user.username,
    createdAt: user.createdAt,
  };
}

export async function signUp(input: SignUpInput): Promise<User> {
  await wait(550);
  const db = readDb();
  const email = input.email.trim().toLowerCase();
  const username = input.username.trim().toLowerCase();

  if (db.users.some((user) => user.email === email)) {
    throw new Error("An account with this email already exists.");
  }
  if (db.users.some((user) => user.username === username)) {
    throw new Error("That username is taken.");
  }

  const user = {
    id: newId("u"),
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    email,
    username,
    createdAt: timestamp(),
    password: input.password,
  };

  db.users.push(user);
  writeDb(db);
  return stripPassword(user);
}

export async function signIn(input: SignInInput): Promise<User> {
  await wait(500);
  const db = readDb();
  const email = input.email.trim().toLowerCase();
  const found = db.users.find((user) => user.email === email);

  if (!found || found.password !== input.password) {
    throw new Error("Invalid email or password.");
  }

  return stripPassword(found);
}

export async function signOut(): Promise<void> {
  await wait(120);
}
