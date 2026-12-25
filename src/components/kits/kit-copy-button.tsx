"use client";

import { useEffect, useRef, useState } from "react";
import { useCodeGate, type CopyMeta } from "@/components/auth/code-gate";
import { CopyGlyph } from "@/components/landing/icons";
import { FOCUS } from "@/components/docs/gallery-controls";
import { copyPending } from "@/lib/handoff";
import { writeClipboard } from "@/lib/some-uiux/utils";
import { cn } from "@/lib/utils";

const LOOKS = {
  primary: "h-10 rounded-full bg-foreground px-4.5 text-[14px] text-background active:scale-[0.98] pointer-coarse:h-11",
  quiet: "h-8 rounded-lg border bg-background px-2.5 text-[12.5px] hover:bg-muted pointer-coarse:h-11 pointer-coarse:px-3.5",
};

/**
 * Copies a kit's prompt or command, for signed-in readers once the site's sign-in is on. `from`: the address of the text,
 * fetched on the click, instead of the text itself. `of` names the kit for screen readers where several buttons are alike.
 * `item` and `kind` say what is counted: `kit-<id>`, or `kits` for the prompt that lets the agent choose.
 */
export function KitCopyButton({ item, kind, text, from, label, of, look = "quiet", className }: CopyMeta & { text?: string; from?: string; label: string; of?: string; look?: keyof typeof LOOKS; className?: string }) {
  const { run } = useCodeGate({ item, kind });
  const [said, setSaid] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const say = (what: string, ms: number) => {
    clearTimeout(timer.current);
    setSaid(what);
    timer.current = setTimeout(() => setSaid(""), ms);
  };
  const read = async () => {
    const res = await fetch(from!);
    if (!res.ok) throw new Error(String(res.status));
    return res.text();
  };
  // Signed out with sign-in on, `run` opens the dialog instead and nothing is said here.
  const onClick = () =>
    void run(async () => {
      await (text === undefined ? copyPending(read(), writeClipboard) : writeClipboard(text));
      say("Copied", 1600);
    }).catch(() => say("Could not copy", 4000));
  return (
    <button type="button" onClick={onClick} className={cn("relative z-10 inline-flex flex-none cursor-pointer items-center justify-center gap-2 font-medium transition-[background-color,scale] duration-(--su-dur-fast) ease-(--su-ease-out)", LOOKS[look], FOCUS, className)}>
      <CopyGlyph copied={said === "Copied"} className="size-3.5" />
      {/* The answer takes the label's place in the same cell, so the button keeps its width. */}
      <span className="grid text-left">
        <span className={cn("[grid-area:1/1]", said && "invisible")}>
          {label}
          {of && <span className="sr-only"> of {of}</span>}
        </span>
        <span aria-live="polite" className="[grid-area:1/1]">
          {said}
        </span>
      </span>
    </button>
  );
}
