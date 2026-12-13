"use client";

import { QuestionCard } from "@/components/ui/some-uiux/question-card/question-card";
import type { QuizQuestion } from "@/lib/some-uiux/quiz";

export const title = "Reveal at the end";

const question: QuizQuestion = {
  id: "loop",
  kind: "single",
  prompt: "What does an agent do first in its loop?",
  choices: [
    { id: "read", label: "Reads the task and what it knows so far" },
    { id: "write", label: "Writes the final answer" },
    { id: "ask", label: "Asks a person to approve" },
    { id: "close", label: "Closes the run" },
  ],
  answer: ["read"],
  explanation: "An agent starts by reading the task and its context, then decides on the next step.",
};

export default function RevealAtTheEndExample() {
  return (
    <div className="py-4">
      <QuestionCard question={question} number={1} reveal={false} submitLabel="Lock in answer" className="max-w-[528px]" />
    </div>
  );
}
