import { describe, expect, it } from "vitest";
import { initialsOf } from "./workspace-avatar";

describe("initialsOf", () => {
  it("uses the first letters of the first two words", () => {
    expect(initialsOf("Biology 101")).toBe("B1");
    expect(initialsOf("research methods course")).toBe("RM");
  });

  it("uses two letters of a single word", () => {
    expect(initialsOf("Chemistry")).toBe("CH");
  });

  it("falls back to a question mark for an empty name", () => {
    expect(initialsOf("   ")).toBe("?");
  });
});
