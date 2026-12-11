import { describe, expect, it } from "vitest";
import { pickWorkspaceSlug } from "./workspace-entry";

const spaces = [{ slug: "bio" }, { slug: "research" }];

describe("pickWorkspaceSlug", () => {
  it("opens the last-opened workspace when the user still belongs to it", () => {
    expect(pickWorkspaceSlug(spaces, "research")).toBe("research");
  });

  it("falls back to the first workspace when the last one is gone", () => {
    expect(pickWorkspaceSlug(spaces, "deleted-one")).toBe("bio");
  });

  it("falls back to the first workspace when nothing was saved", () => {
    expect(pickWorkspaceSlug(spaces, undefined)).toBe("bio");
  });

  it("returns null when the user has no workspaces, so the empty state shows", () => {
    expect(pickWorkspaceSlug([], "bio")).toBeNull();
  });
});
