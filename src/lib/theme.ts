import { create } from "zustand";

type Theme = "dark" | "light";

interface ThemeStore {
  theme: Theme;
  toggle: () => void;
}

export const useThemeStore = create<ThemeStore>((set) => ({
  theme: "dark",
  toggle: () =>
    set((s) => {
      const next = s.theme === "dark" ? "light" : "dark";
      if (typeof window !== "undefined") {
        localStorage.setItem("hemelite-theme", next);
        document.documentElement.setAttribute("data-theme", next);
      }
      return { theme: next };
    }),
}));

/** Call once on mount to hydrate from localStorage / system preference. */
export function hydrateTheme() {
  if (typeof window === "undefined") return;
  const stored = localStorage.getItem("hemelite-theme") as Theme | null;
  let activeTheme: Theme = "dark";
  if (stored === "light" || stored === "dark") {
    activeTheme = stored;
  } else if (window.matchMedia("(prefers-color-scheme: light)").matches) {
    activeTheme = "light";
  }
  useThemeStore.setState({ theme: activeTheme });
  document.documentElement.setAttribute("data-theme", activeTheme);
}
