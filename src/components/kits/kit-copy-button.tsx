"use client";

import { useEffect, useRef, useState } from "react";
import { useCodeGate, type CopyMeta } from "@/components/auth/code-gate";
import { Icon } from "@/components/site/icons";
import { copyPending } from "@/lib/handoff";
import { hit } from "@/lib/hits";
import { writeClipboard } from "@/lib/some-uiux/utils";
import { cn } from "@/lib/utils";

/**
 * Copies a kit's prompt or command. The command is free, as everywhere; the prompt needs an account once the site's sign-in
 * is on, and the button says so before it is pressed. `from`: the address of the text,
 * fetched on the click, instead of the text itself. `of` names the kit for screen readers where several buttons are alike.
 * `item` and `kind` say what is counted: `kit-<id>`, or `kits` for the prompt that lets the agent choose.
 */
export function KitCopyButton({ item, kind, text, from, label, of, look = "quiet", className }: CopyMeta & { text?: string; from?: string; label: string; of?: string; look?: "primary" | "quiet"; className?: string }) {
  const { run, locked, status } = useCodeGate({ item, kind });
  const free = kind === "kit_command";
  const asks = locked && !free;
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
  const copy = async () => {
    await (text === undefined ? copyPending(read(), writeClipboard) : writeClipboard(text));
    say("Copied", 1600);
  };
  const onClick = () => {
    // A command copied without an account is counted without a name.
    const done = free && status !== "signed-in" ? copy().then(() => hit({ type: "item_command", key: item })) : run(copy);
    void done.catch(() => say("Could not copy", 4000));
  };
  return (
    <button type="button" onClick={onClick} data-fill={look === "primary" ? "" : undefined} className={cn("site-btn flex-none", className)}>
      {!asks && <Icon name={said === "Copied" ? "check" : "copy"} />}
      {/* The answer takes the label's place in the same cell, so the button keeps its width. */}
      <span className="grid text-left">
        <span className={cn("[grid-area:1/1]", said && "invisible")}>
          {asks ? "Sign in free to copy" : label}
          {of && <span className="sr-only"> of {of}</span>}
        </span>
        <span aria-live="polite" className="[grid-area:1/1]">
          {said}
        </span>
      </span>
    </button>
  );
}
