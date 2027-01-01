"use client";

import { useRef } from "react";
import { Icon } from "@/components/site/icons";
import { toast } from "@/components/site/toast";
import { writeClipboard } from "@/lib/some-uiux/utils";

/** A prompt to read and the button that copies it. Free, without an account. */
export function CopyPrompt({ text }: { text: string }) {
  const source = useRef<HTMLParagraphElement>(null);
  const copy = async () => {
    try {
      await writeClipboard(text);
      toast("Prompt copied. Paste it to your agent.");
    } catch {
      if (source.current) window.getSelection()?.selectAllChildren(source.current);
      toast("The browser blocked copying. The text is selected: press Ctrl+C or ⌘C.");
    }
  };
  return (
    <div className="site-take home-ask">
      <p ref={source}>{text}</p>
      <button type="button" className="site-btn" data-fill="" onClick={() => void copy()}>
        <Icon name="copy" />
        Copy prompt
      </button>
    </div>
  );
}
