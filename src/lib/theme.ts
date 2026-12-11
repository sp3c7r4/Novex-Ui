export type ThemePreference = "light" | "dark" | "system";
export const THEME_KEY = "boycode-theme";

export function parseTheme(value: string | null): ThemePreference {
  return value === "light" || value === "dark" ? value : "system";
}

export function isDark(pref: ThemePreference, systemDark: boolean): boolean {
  return pref === "system" ? systemDark : pref === "dark";
}

/* @info - Runs in <head> before first paint so the page never flashes the wrong theme.
   Keep it in step with parseTheme/isDark above. */
export const THEME_BOOT_SCRIPT = `try{var p=localStorage.getItem("${THEME_KEY}");var d=p==="dark"||(p!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){document.documentElement.classList.add("dark")}`;
