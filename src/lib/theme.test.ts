import { describe, expect, it } from "vitest";
import { isDark, parseTheme } from "./theme";

describe("parseTheme", () => {
  it("keeps a saved light or dark choice", () => {
    expect(parseTheme("light")).toBe("light");
    expect(parseTheme("dark")).toBe("dark");
  });

  it("treats nothing saved, or junk, as follow-the-system", () => {
    expect(parseTheme(null)).toBe("system");
    expect(parseTheme("purple")).toBe("system");
  });
});

describe("isDark", () => {
  it("lets an explicit choice beat the system setting", () => {
    expect(isDark("light", true)).toBe(false);
    expect(isDark("dark", false)).toBe(true);
  });

  it("follows the system when the choice is system", () => {
    expect(isDark("system", true)).toBe(true);
    expect(isDark("system", false)).toBe(false);
  });
});
