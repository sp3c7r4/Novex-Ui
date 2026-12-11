import { describe, expect, it } from "vitest";
import type { User } from "@/types";
import { postAuthPath, safeRedirect } from "./onboarding";

const user = (onboarded?: boolean): User => ({
  id: "u",
  firstName: "Ada",
  lastName: "L",
  email: "a@example.com",
  username: "ada",
  createdAt: "2026-01-01T00:00:00.000Z",
  ...(onboarded !== undefined && { onboarded }),
});

describe("postAuthPath", () => {
  it("sends a new account to onboarding, carrying where it was going", () => {
    expect(postAuthPath(user(false), "/dashboard")).toBe("/onboarding");
    expect(postAuthPath(user(false), "/invite/abc")).toBe(
      "/onboarding?redirect=%2Finvite%2Fabc",
    );
  });

  it("sends an onboarded account, or an old saved session, straight on", () => {
    expect(postAuthPath(user(true), "/w/bio")).toBe("/w/bio");
    expect(postAuthPath(user(), "/dashboard")).toBe("/dashboard");
  });
});

describe("safeRedirect", () => {
  it("keeps site paths and refuses anything that could leave the site", () => {
    expect(safeRedirect("/w/bio")).toBe("/w/bio");
    expect(safeRedirect("https://evil.example.com")).toBe("/dashboard");
    expect(safeRedirect("//evil.example.com")).toBe("/dashboard");
    expect(safeRedirect(null)).toBe("/dashboard");
  });
});
