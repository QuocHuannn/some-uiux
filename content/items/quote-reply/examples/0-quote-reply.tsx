"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { QuoteReply, QuotedReply } from "@/components/ui/some-uiux/quote-reply/quote-reply";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Quote Reply";

const LABEL: Record<string, string> = { quote: "Replying to", explain: "Explain", rewrite: "Rewrite" };
const PHRASE = "use the event id to skip an event you have already handled";

export default function Example() {
  const [quote, setQuote] = useState<{ action: string; text: string } | null>({ action: "explain", text: "Delivery is at-least-once" });
  const messageRef = useRef<HTMLDivElement>(null);

  // Demo only: select a phrase in the message, as a reader would with the mouse.
  const selectPhrase = () => {
    const root = messageRef.current;
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const at = node.textContent?.indexOf(PHRASE) ?? -1;
      if (at < 0) continue;
      const range = document.createRange();
      range.setStart(node, at);
      range.setEnd(node, at + PHRASE.length);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      return;
    }
  };

  return (
    <>
      <div className="mx-auto w-full max-w-xl px-1 pt-14 pb-8 sm:px-0">
        <QuoteReply onAction={(action, text) => setQuote({ action, text })}>
          <div ref={messageRef} className="grid gap-3 text-[15px] leading-[1.75] text-foreground/90">
            <p>Run events reached dashboards up to six minutes late on Monday, and none were lost. The delay came from the retry queue, which was draining a backlog of failed deliveries.</p>
            <p>Delivery is at-least-once, so a retried webhook can arrive after a newer one. In your handler, {PHRASE}, and answer with 200 before doing the slow work.</p>
          </div>
        </QuoteReply>

        <div className="mt-6 rounded-2xl border bg-card p-2 shadow-xs transition-[border-color,box-shadow] duration-(--su-dur-fast) focus-within:border-ring focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ring)_22%,transparent)]">
          {quote && <QuotedReply text={quote.text} label={LABEL[quote.action] ?? "Replying to"} onRemove={() => setQuote(null)} className="mb-2" />}
          <textarea
            aria-label="Message"
            rows={2}
            placeholder={quote ? "Add a question about it…" : "Ask a follow-up…"}
            className="block w-full resize-none rounded-lg bg-transparent px-2 py-1.5 transition-colors duration-(--su-dur-fast) focus-visible:bg-muted/50 text-[13.5px] leading-6 outline-none placeholder:text-muted-foreground pointer-coarse:text-base"
          />
        </div>
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onMouseDown={(e) => e.preventDefault()} onClick={selectPhrase}>
            Select a phrase
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
