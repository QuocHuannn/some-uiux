"use client";

import { useState } from "react";
import { QuizPlayer } from "@/components/ui/some-uiux/blocks/education/quiz-player";
import { QUIZ } from "../../gradebook/data";

export const title = "Reveal at the end, with a timer";

export default function QuizPlayerEndExample() {
  const [done, setDone] = useState<string | null>(null);
  return (
    <div className="w-full max-w-[600px] p-2 sm:p-4">
      <QuizPlayer quiz={QUIZ} feedback="end" passPercent={70} onComplete={({ score, responses }) => setDone(`onComplete: ${score.percent}% with ${responses.length} responses.`)} />
      {done && (
        <p className="mt-3 text-center font-mono text-xs text-muted-foreground" aria-live="polite">
          {done}
        </p>
      )}
    </div>
  );
}
