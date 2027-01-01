"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/site/icons";
import { toast } from "@/components/site/toast";
import { writeClipboard } from "@/lib/some-uiux/utils";

/**
 * Copies a text that is free to all: no sign-in. `said`: the message at the foot of the screen, which also says what to do
 * with it. Where the browser blocks the clipboard, the text is shown to be copied by hand.
 */
export function CopyButton({ text, label, said, fill = false }: { text: string; label: string; said: string; fill?: boolean }) {
  const [done, setDone] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const timer = useRef(0);
  const source = useRef<HTMLParagraphElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (blocked && source.current) window.getSelection()?.selectAllChildren(source.current);
  }, [blocked]);
  const copy = async () => {
    try {
      await writeClipboard(text);
      setBlocked(false);
      toast(said);
      setDone(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setDone(false), 1600);
    } catch {
      setBlocked(true);
      toast("The browser blocked copying. The text is selected: press Ctrl+C or ⌘C.");
    }
  };
  return (
    <>
      <button type="button" className="site-btn" data-fill={fill ? "" : undefined} onClick={() => void copy()}>
        <Icon name={done ? "check" : "copy"} />
        {label}
      </button>
      {blocked && (
        <p ref={source} className="home-blocked">
          {text}
        </p>
      )}
    </>
  );
}
