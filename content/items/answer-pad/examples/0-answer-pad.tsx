"use client";

import { useEffect, useState } from "react";
import { AnswerPad } from "@/components/ui/some-uiux/answer-pad/answer-pad";
import { Switch } from "@/components/ui/some-uiux/switch";
import type { QuizQuestion } from "@/lib/some-uiux/quiz";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Answer Pad";

const QUESTIONS: QuizQuestion[] = [
  { id: "plants", kind: "single", prompt: "What do plants take in from the air to make food?", choices: [{ id: "a", label: "Oxygen" }, { id: "b", label: "Carbon dioxide" }, { id: "c", label: "Nitrogen" }, { id: "d", label: "Helium" }], answer: ["b"] },
  { id: "approve", kind: "multi", prompt: "Which of these are prime numbers?", choices: [{ id: "a", label: "21" }, { id: "b", label: "29" }, { id: "c", label: "31" }, { id: "d", label: "33" }], answer: ["b", "c"], points: 2 },
  { id: "boil", kind: "truefalse", prompt: "Water boils at 100°C at sea level.", answer: ["true"] },
  { id: "word", kind: "short", prompt: "What gas do we breathe out?", answer: ["carbon dioxide", "co2"] },
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function AnswerPadExample() {
  const [n, setN] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [offline, setOffline] = useState(false);
  const [left, setLeft] = useState(14);

  useEffect(() => {
    if (revealed) return;
    const id = window.setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [n, revealed]);

  // Back online: a saved answer goes again.
  useEffect(() => {
    if (!offline) window.dispatchEvent(new Event("online"));
  }, [offline]);

  return (
    <>
      <AnswerPad
          question={QUESTIONS[n]!}
          revealed={revealed}
          secondsLeft={left}
          onSubmit={async () => {
            await sleep(400);
            if (offline) throw new Error("offline");
          }}
      />
      <ExamplePanel>
        <div>
        <label className="flex items-center gap-2 text-[13px]">
          <Switch aria-label="Reveal" checked={revealed} onCheckedChange={setRevealed} /> Reveal
        </label>
        <label className="flex items-center gap-2 text-[13px]">
          <Switch aria-label="Offline" checked={offline} onCheckedChange={setOffline} /> Offline
        </label>
        <button
          type="button"
          className="text-[13px] underline underline-offset-2 justify-self-start"
          onClick={() => {
            setN((i) => (i + 1) % QUESTIONS.length);
            setRevealed(false);
            setLeft(14);
          }}
        >
          Next question
        </button>
        </div>
      </ExamplePanel>
    </>
  );
}
