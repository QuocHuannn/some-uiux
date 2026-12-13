"use client";

import { useState } from "react";
import { QuizBuilder } from "@/components/ui/some-uiux/blocks/education/quiz-builder";
import type { Quiz, QuizQuestion } from "@/lib/some-uiux/quiz";
import { QUIZ } from "../../gradebook/data";

export const title = "Quiz Builder";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A stand-in for your own model or service: every sentence of the text becomes a true or false question. */
async function demoGenerate(text: string): Promise<QuizQuestion[]> {
  await sleep(700);
  const sentences = text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  if (sentences.length === 0) throw new Error("Paste a little more text first.");
  return sentences.slice(0, 5).map((s, i) => ({ id: `gen${i + 1}`, kind: "truefalse", prompt: s, answer: ["true"] }));
}

export default function QuizBuilderExample() {
  const [quiz, setQuiz] = useState<Quiz>(QUIZ);
  return (
    <div className="w-full max-w-[900px] p-2 sm:p-4">
      <QuizBuilder value={quiz} onChange={setQuiz} onGenerate={demoGenerate} />
    </div>
  );
}
