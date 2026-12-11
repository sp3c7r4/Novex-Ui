import { describe, expect, it } from "vitest";
import { parseUserAgent } from "./user-agent";

describe("parseUserAgent", () => {
  it("reads Chrome on Windows as a desktop", () => {
    const ua =
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    expect(parseUserAgent(ua)).toEqual({
      browser: "Chrome",
      os: "Windows",
      deviceType: "desktop",
    });
  });

  it("calls Edge Edge, not Chrome, even though its string says Chrome", () => {
    const ua =
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 Edg/124.0.0.0";
    expect(parseUserAgent(ua).browser).toBe("Edge");
  });

  it("calls Safari on an iPhone a mobile Safari on iOS", () => {
    const ua =
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
    expect(parseUserAgent(ua)).toEqual({
      browser: "Safari",
      os: "iOS",
      deviceType: "mobile",
    });
  });

  it("treats Android without the Mobile token as a tablet", () => {
    const ua =
      "Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    expect(parseUserAgent(ua).deviceType).toBe("tablet");
  });

  it("returns Unknown for an empty string instead of throwing", () => {
    expect(parseUserAgent("")).toEqual({
      browser: "Unknown",
      os: "Unknown",
      deviceType: "desktop",
    });
  });
});
