"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SentenceConfirmPanel } from "@/components/ui/some-uiux/sentence-confirm/sentence-confirm";

export const title = "Sentence Confirm";
export const flush = true;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function SentenceConfirmExample() {
  const [round, setRound] = useState(0);
  const [gone, setGone] = useState(false);
  return (
    <div className="mx-auto flex min-h-[420px] w-full max-w-md flex-col justify-center px-3 py-8">
      <SentenceConfirmPanel
        key={round}
        verb="Delete"
        object="Winter in the north"
        done="Deleted"
        keep="Keep"
        description="214 photos and 38 comments go with the album. People you shared it with keep the copies they saved."
        labels={{ working: "Deleting…" }}
        onConfirm={() => wait(1100).then(() => setGone(true))}
        onKeep={() => setRound((n) => n + 1)}
      />
      <Button
        variant="ghost"
        size="sm"
        className={gone ? "mt-3 self-start" : "invisible mt-3 self-start"}
        onClick={() => {
          setGone(false);
          setRound((n) => n + 1);
        }}
      >
        Reset demo
      </Button>
    </div>
  );
}
