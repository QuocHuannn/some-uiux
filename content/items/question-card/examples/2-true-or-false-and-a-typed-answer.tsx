"use client";

import { QuestionCard } from "@/components/ui/some-uiux/question-card/question-card";
import type { QuizQuestion } from "@/lib/some-uiux/quiz";

export const title = "True or false, and a typed answer";

const retry: QuizQuestion = {
  id: "retry",
  kind: "truefalse",
  prompt: "A failed tool call can be retried by the agent.",
  answer: ["true"],
  explanation: "The error comes back as a tool result, so the agent can fix its input and call again.",
};

const prompt: QuizQuestion = {
  id: "prompt",
  kind: "short",
  prompt: "What is the text you send to a model called?",
  answer: ["prompt", "a prompt", "the prompt"],
  explanation: "It is the prompt: the instructions and context the model reads.",
};

export default function TrueFalseShortExample() {
  return (
    <div className="flex flex-col gap-4 py-4">
      <QuestionCard question={retry} number={3} className="max-w-[528px]" />
      <QuestionCard question={prompt} number={4} className="max-w-[528px]" />
    </div>
  );
}
