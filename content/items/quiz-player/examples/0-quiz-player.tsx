"use client";

import { useState } from "react";
import { QuizPlayer } from "@/components/ui/some-uiux/blocks/education/quiz-player";
import { SHORT_QUIZ } from "../../gradebook/data";

export const title = "Quiz Player";

export default function QuizPlayerExample() {
  const [done, setDone] = useState<string | null>(null);
  return (
    <div className="w-full max-w-[600px] p-2 sm:p-4">
      <QuizPlayer quiz={SHORT_QUIZ} passPercent={70} onComplete={({ score, responses }) => setDone(`onComplete: ${score.percent}% with ${responses.length} responses.`)} />
      {done && (
        <p className="mt-3 text-center font-mono text-xs text-muted-foreground" aria-live="polite">
          {done}
        </p>
      )}
    </div>
  );
}
