"use client";

import { QuestionCard } from "@/components/ui/some-uiux/question-card/question-card";
import type { QuizQuestion } from "@/lib/some-uiux/quiz";

export const title = "Multiple choice with partial credit";

const question: QuizQuestion = {
  id: "approve",
  kind: "multi",
  prompt: "Which of these should wait for a person to approve?",
  choices: [
    { id: "drop", label: "Deleting a production table" },
    { id: "docs", label: "Reading a public docs page" },
    { id: "email", label: "Emailing a customer" },
    { id: "ls", label: "Listing files in a folder" },
  ],
  answer: ["drop", "email"],
  points: 2,
  explanation: "Anything that changes data or reaches a person outside the team waits for approval; reads do not.",
};

export default function MultipleChoiceExample() {
  return (
    <div className="py-4">
      <QuestionCard question={question} number={2} className="max-w-[528px]" />
    </div>
  );
}
