"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Toaster } from "sonner";
import {
  isDark,
  parseTheme,
  THEME_KEY,
  type ThemePreference,
} from "@/lib/theme";

type ThemeContextValue = {
  preference: ThemePreference;
  setPreference: (next: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  preference: "system",
  setPreference: () => {},
});

export const useTheme = () => useContext(ThemeContext);

const systemQuery = () => matchMedia("(prefers-color-scheme: dark)");

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>("system");
  const [dark, setDark] = useState(true);

  const apply = useCallback((pref: ThemePreference) => {
    const next = isDark(pref, systemQuery().matches);
    document.documentElement.classList.toggle("dark", next);
    setDark(next);
  }, []);

  useEffect(() => {
    const saved = parseTheme(localStorage.getItem(THEME_KEY));
    setPreferenceState(saved);
    apply(saved);
  }, [apply]);

  // Only the "system" choice reacts to the OS switching.
  useEffect(() => {
    if (preference !== "system") return;
    const query = systemQuery();
    const onChange = () => apply("system");
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [preference, apply]);

  const setPreference = useCallback(
    (next: ThemePreference) => {
      localStorage.setItem(THEME_KEY, next);
      setPreferenceState(next);
      apply(next);
    },
    [apply],
  );

  return (
    <ThemeContext.Provider value={{ preference, setPreference }}>
      {children}
      <Toaster
        position="top-right"
        theme={dark ? "dark" : "light"}
        toastOptions={{
          classNames: { toast: "bg-card text-card-foreground" },
        }}
      />
    </ThemeContext.Provider>
  );
}
