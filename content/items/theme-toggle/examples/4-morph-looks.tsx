"use client";

import { useEffect, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ThemeToggle, resolveTheme, type Theme, type ThemeToggleAppearance } from "@/components/ui/some-uiux/theme-toggle";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Morph looks";
export const flush = true;

type Size = "sm" | "md" | "lg";

const LOOKS: { appearance: ThemeToggleAppearance; caption: string }[] = [
  { appearance: "pill", caption: "Pill" },
  { appearance: "medallion", caption: "Medallion" },
  { appearance: "labeled", caption: "Labeled" },
];

export default function MorphLooksExample() {
  // One shared theme, so the three looks always agree with each other and with the page.
  const [theme, setTheme] = useState<Theme>("system");
  const [size, setSize] = useState<Size>("md");

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem("theme");
    } catch {
      /* private mode */
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the saved theme is read after mount so the server and first client render agree
    if (saved === "light" || saved === "dark" || saved === "system") setTheme(saved);
  }, []);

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
    <div className="flex flex-wrap items-end justify-center gap-x-10 gap-y-6 px-4 py-12">
      {LOOKS.map((l) => (
        <div key={l.appearance} className="flex flex-col items-center gap-3">
          <div className="grid h-11 place-items-center">
            <ThemeToggle appearance={l.appearance} size={size} theme={theme} onThemeChange={change} />
          </div>
          <span className="text-[12.5px] text-muted-foreground">{l.caption}</span>
        </div>
      ))}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl
              size="sm"
              aria-label="Size"
              value={size}
              onValueChange={(v) => setSize(v as Size)}
              options={[
                { value: "sm", label: "Small" },
                { value: "md", label: "Medium" },
                { value: "lg", label: "Large" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
