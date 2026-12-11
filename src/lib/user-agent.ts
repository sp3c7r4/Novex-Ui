export type DeviceType = "desktop" | "mobile" | "tablet";
export type BrowserName =
  | "Edge"
  | "Opera"
  | "Firefox"
  | "Chrome"
  | "Safari"
  | "Unknown";

export interface ParsedAgent {
  browser: BrowserName;
  os: string;
  deviceType: DeviceType;
}

/* @info - Order matters: Edge and Opera also say "Chrome", and Chrome also says
   "Safari", so the more specific token is tested first.
   shortcut: regex sniffing covers the mainstream browsers; use a UA library only
   if the devices list needs exact versions or bots. */
export function parseUserAgent(ua: string): ParsedAgent {
  const browser: BrowserName = /Edg(e|A|iOS)?\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /Firefox\/|FxiOS\//.test(ua)
        ? "Firefox"
        : /Chrome\/|CriOS\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : "Unknown";

  // iPadOS 13+ reports as Mac, so "Macintosh" with touch is not detectable from the string alone.
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Android/.test(ua)
      ? "Android"
      : /iPhone|iPad|iPod/.test(ua)
        ? "iOS"
        : /Mac OS X|Macintosh/.test(ua)
          ? "macOS"
          : /CrOS/.test(ua)
            ? "ChromeOS"
            : /Linux/.test(ua)
              ? "Linux"
              : "Unknown";

  const deviceType: DeviceType = /iPad|Tablet/.test(ua)
    ? "tablet"
    : /Android/.test(ua) && !/Mobile/.test(ua)
      ? "tablet"
      : /Mobi|iPhone|Android/.test(ua)
        ? "mobile"
        : "desktop";

  return { browser, os, deviceType };
}
