"use client";

import { QuestionFlow, type FlowStep } from "@/components/ui/some-uiux/question-flow/question-flow";

export const title = "Answered, in a past turn";

const STEPS: FlowStep[] = [
  {
    id: "size",
    title: "How many people will use it?",
    options: [
      { id: "small", label: "Up to 10" },
      { id: "mid", label: "10 to 50" },
      { id: "large", label: "More than 50" },
    ],
  },
  {
    id: "needs",
    title: "What do you need on day one?",
    selectionMode: "multiple",
    options: [
      { id: "sso", label: "Single sign-on" },
      { id: "audit", label: "Audit log" },
      { id: "api", label: "API access" },
    ],
  },
];

export default function AnsweredExample() {
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 py-4">
      <QuestionFlow title="Plan check" steps={STEPS} value={{ size: ["mid"], needs: ["sso", "api"] }} submitted />
      <QuestionFlow title="Plan check" steps={STEPS} disabled />
    </div>
  );
}
