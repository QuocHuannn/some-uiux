"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SentenceConfirm } from "@/components/ui/some-uiux/sentence-confirm/sentence-confirm";

export const title = "Not a loss, but final";
export const flush = true;

export default function NotALoss() {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  return (
    <div className="mx-auto min-h-[260px] w-full max-w-lg px-3 py-8">
      <div className="rounded-2xl border bg-card p-5">
        <p className="text-[13px] text-muted-foreground">Letter from the garden, May</p>
        <h3 className="mt-1 text-[19px] leading-snug font-semibold tracking-[-0.01em]">What the snails left us</h3>
        <p className="mt-2 text-[14px] leading-relaxed text-pretty text-muted-foreground">Two beds of beans, half the lettuce and a surprising number of peas. Here is what we plant now.</p>
        <div className="mt-5 flex items-center gap-3">
          <Button size="lg" disabled={sent && !open} onClick={() => setOpen(true)}>
            {sent ? "Sent" : "Send"}
          </Button>
          {sent && !open && (
            <Button size="lg" variant="ghost" autoFocus onClick={() => setSent(false)}>
              Reset demo
            </Button>
          )}
        </div>
      </div>
      <SentenceConfirm
        open={open}
        onOpenChange={setOpen}
        tone="primary"
        verb="Send"
        keep="Don’t send"
        object="this letter to 2,310 readers"
        done="Sent"
        description="It goes out at once. A letter that is out cannot be called back."
        holdMs={900}
        onConfirm={() => setSent(true)}
      />
    </div>
  );
}
