"use client";

import { useEffect, useState } from "react";
import { StreamOverlay, leaderboard } from "@/components/ui/some-uiux/blocks/education/stream-overlay";
import { Switch } from "@/components/ui/some-uiux/switch";
import type { QuizQuestion, QuizResponse } from "@/lib/some-uiux/quiz";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Stream Overlay";

const QUESTION: QuizQuestion = {
  id: "prime",
  kind: "single",
  prompt: "Which of these is a prime number?",
  choices: [
    { id: "a", label: "21" },
    { id: "b", label: "27" },
    { id: "c", label: "29" },
    { id: "d", label: "33" },
  ],
  answer: ["c"],
  timeLimitSec: 20,
  explanation: "29 can only be divided by 1 and itself. The others all divide by 3.",
};

const START = [1, 5, 10, 3];
const PLAYERS = [
  { id: "zane", name: "Zane", score: 1281 },
  { id: "elena", name: "Elena", score: 1279 },
  { id: "olu", name: "Olu", score: 1276 },
  { id: "grace", name: "Grace", score: 1272 },
  { id: "sam", name: "Sam", score: 1266 },
  { id: "hiro", name: "Hiro", score: 1260 },
  { id: "mina", name: "Mina", score: 1255 },
];

const CHECKER = {
  backgroundColor: "#8a8a8a",
  backgroundImage: "linear-gradient(45deg, #6f6f6f 25%, transparent 25%, transparent 75%, #6f6f6f 75%), linear-gradient(45deg, #6f6f6f 25%, transparent 25%, transparent 75%, #6f6f6f 75%)",
  backgroundSize: "24px 24px",
  backgroundPosition: "0 0, 12px 12px",
};
const VIDEO = { backgroundImage: "linear-gradient(135deg, #1f2937, #0f172a 55%, #1e1b4b)" };

const responsesFrom = (counts: number[]): QuizResponse[] => {
  const out: QuizResponse[] = [];
  counts.forEach((n, i) => {
    for (let k = 0; k < n; k++) out.push({ questionId: QUESTION.id, studentId: `s${i}-${k}`, value: [QUESTION.choices![i]!.id], atMs: out.length });
  });
  return out;
};

const ADD = [2, 1, 2, 3, 1, 2, 0, 2, 1, 2, 3];
const CYCLE = 26;
const BONUS = [0, 38, 22, 0, 4, 30, 12];

/** The whole round as a function of the second it is at: answers arrive, the ring runs down, the answer is revealed, the board moves, and it starts again. */
function roundAt(t: number) {
  const counts = [...START];
  for (let i = 0; i < Math.min(t, ADD.length); i++) counts[ADD[i]!]!++;
  const left = Math.max(0, 11 - t);
  const scored = t >= 13;
  const players = PLAYERS.map((p, i) => ({ ...p, score: p.score + (scored ? BONUS[i]! : 0) }));
  return { counts, left, players, revealed: left === 0 };
}

export default function StreamOverlayExample() {
  const [checker, setChecker] = useState(true);
  const [guides, setGuides] = useState(false);
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setT((x) => (x + 1) % CYCLE), 1000);
    return () => window.clearInterval(id);
  }, []);
  const r = roundAt(t);
  const board = leaderboard(r.players, PLAYERS.map((p) => p.id));

  return (
    <>
      <div className="relative aspect-video w-full overflow-hidden rounded-xl border" style={checker ? CHECKER : VIDEO}>
        <StreamOverlay question={QUESTION} responses={responsesFrom(r.counts)} classSize={30} secondsLeft={r.left} revealed={r.revealed} leaderboard={board} guides={guides} />
      </div>
      <ExamplePanel>
        <div>
        <label className="flex items-center gap-2 text-[13px]">
          <Switch aria-label="Checkerboard" checked={checker} onCheckedChange={setChecker} /> Checkerboard
        </label>
        <label className="flex items-center gap-2 text-[13px]">
          <Switch aria-label="Safe-area guides" checked={guides} onCheckedChange={setGuides} /> Safe-area guides
        </label>
        </div>
      </ExamplePanel>
    </>
  );
}
