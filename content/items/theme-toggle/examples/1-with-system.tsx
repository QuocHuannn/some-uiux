"use client";

import { useState } from "react";
import { ThemeToggle, resolveTheme, type Theme } from "@/components/ui/some-uiux/theme-toggle";

export const title = "With system";
export const flush = true;

const LABEL: Record<Theme, string> = { light: "Light", dark: "Dark", system: "System" };

export default function WithSystemExample() {
  const [theme, setTheme] = useState<Theme>("system");

  const change = (next: Theme) => {
    setTheme(next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* private mode */
    }
    const systemDark = typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", resolveTheme(next, systemDark) === "dark");
  };

  return (
    <div className="flex items-center justify-center gap-4 px-4 py-16">
      <ThemeToggle cycle theme={theme} onThemeChange={change} />
      <span className="text-[13.5px] text-muted-foreground">
        Now: <span className="font-medium text-foreground">{LABEL[theme]}</span>
      </span>
    </div>
  );
}
