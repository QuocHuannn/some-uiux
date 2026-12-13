"use client";

import { useEffect, useRef, useState } from "react";
import { LiveResults } from "@/components/ui/some-uiux/blocks/education/live-results";
import type { QuizQuestion, QuizResponse } from "@/lib/some-uiux/quiz";
import type { ClassStudent } from "@/components/ui/some-uiux/blocks/education/class-core";
import { STUDENTS } from "../../gradebook/data";

export const title = "Live Results";

const CLASS: ClassStudent[] = [
  ...STUDENTS,
  ...["Olu Adeyemi", "Pia Lindgren", "Quinn Foster", "Rae Tanaka", "Sam Whitfield", "Tara Boyd", "Uma Patel", "Victor Hale", "Wen Zhao", "Xavi Ruiz", "Yara Nasser", "Zane Mercer", "Amir Cole", "Bea Larsen", "Cody Reed", "Dara Wolfe"].map((name) => ({ id: name.split(" ")[0]!.toLowerCase(), name })),
];

const QUESTIONS: QuizQuestion[] = [
  { id: "plants", kind: "single", prompt: "What do plants take in from the air to make food?", choices: [{ id: "a", label: "Oxygen" }, { id: "b", label: "Carbon dioxide" }, { id: "c", label: "Nitrogen" }, { id: "d", label: "Helium" }], answer: ["b"], timeLimitSec: 20 },
  { id: "prime", kind: "single", prompt: "Which of these is a prime number?", choices: [{ id: "a", label: "21" }, { id: "b", label: "27" }, { id: "c", label: "29" }, { id: "d", label: "33" }], answer: ["c"], timeLimitSec: 20 },
  { id: "boil", kind: "truefalse", prompt: "Water boils at 100°C at sea level.", answer: ["true"], timeLimitSec: 20 },
];

/** Who says what, per question, when a student answers. */
const WEIGHTS: Record<string, number[]> = { plants: [1, 9, 3, 1], prime: [1, 3, 5, 2], boil: [8, 2] };

/** The first question as it stands when the card is drawn: 14 of 30 have answered. */
const FIRST = ["ada", "chloe", "dev", "elena", "grace", "hiro", "olu", "pia", "quinn", "rae", "sam", "tara", "uma", "victor"];
const FIRST_PICKS = ["b", "b", "c", "a", "b", "b", "c", "b", "d", "b", "b", "c", "b", "b"];
const initial = (): QuizResponse[] => FIRST.map((studentId, n) => ({ questionId: "plants", studentId, value: [FIRST_PICKS[n]!], atMs: n }));

/** A small seeded random so every run plays the same. */
function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

function pick(q: QuizQuestion, r: () => number): string {
  const w = WEIGHTS[q.id]!;
  const ids = q.kind === "truefalse" ? ["true", "false"] : q.choices!.map((c) => c.id);
  let t = r() * w.reduce((s, x) => s + x, 0);
  for (let i = 0; i < ids.length; i++) if ((t -= w[i] ?? 1) < 0) return ids[i]!;
  return ids[0]!;
}

export default function LiveResultsExample() {
  const [qi, setQi] = useState(0);
  const [left, setLeft] = useState(14);
  const [revealed, setRevealed] = useState(false);
  const [responses, setResponses] = useState<QuizResponse[]>(initial);
  const random = useRef(rng(11));

  // Answers trickle in while the question is open and the clock counts down.
  useEffect(() => {
    if (revealed) return;
    const q = QUESTIONS[qi]!;
    const id = window.setInterval(() => {
      setLeft((s) => Math.max(0, s - 1));
      setResponses((rs) => {
        const done = new Set(rs.filter((x) => x.questionId === q.id).map((x) => x.studentId));
        const free = CLASS.filter((s) => !done.has(s.id));
        if (free.length === 0 || random.current() < 0.4) return rs;
        const s = free[Math.floor(random.current() * free.length)]!;
        return [...rs, { questionId: q.id, studentId: s.id, value: [pick(q, random.current)], atMs: rs.length }];
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [qi, revealed]);

  const next = () => {
    const n = (qi + 1) % QUESTIONS.length;
    setQi(n);
    setRevealed(false);
    setLeft(n === 0 ? 14 : 20);
    setResponses(n === 0 ? initial() : []);
  };

  return (
    <LiveResults
      question={QUESTIONS[qi]!}
      responses={responses}
      students={CLASS}
      revealed={revealed}
      onReveal={() => setRevealed(true)}
      onNext={next}
      position={{ index: qi, total: QUESTIONS.length }}
      secondsLeft={left}
    />
  );
}
