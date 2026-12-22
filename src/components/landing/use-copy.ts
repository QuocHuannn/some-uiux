import { useEffect, useRef, useState } from "react";
import { writeClipboard } from "@/lib/some-uiux/utils";

/**
 * Copying with its two outcomes: "copied" for a moment, or "blocked" when the browser refuses the clipboard, in which
 * case the text of `source` is selected so Ctrl+C or ⌘C copies it. `said` is the line for a polite live region.
 */
export function useCopy(what: string) {
  const source = useRef<HTMLElement>(null);
  const [state, setState] = useState<"idle" | "copied" | "blocked">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async (text: string) => {
    clearTimeout(timer.current);
    try {
      await writeClipboard(text);
      setState("copied");
      timer.current = setTimeout(() => setState("idle"), 1600);
    } catch {
      if (source.current) window.getSelection()?.selectAllChildren(source.current);
      setState("blocked");
      timer.current = setTimeout(() => setState("idle"), 6000);
    }
  };
  const said = state === "copied" ? "Copied to clipboard" : state === "blocked" ? `Copying is blocked here. The ${what} is selected: press Ctrl+C or ⌘C.` : "";
  return { source, state, copy, said };
}
