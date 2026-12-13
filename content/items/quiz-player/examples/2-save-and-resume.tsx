"use client";

import { useState } from "react";
import { QuizPlayer, type QuizProgress } from "@/components/ui/some-uiux/blocks/education/quiz-player";
import { SHORT_QUIZ } from "../../gradebook/data";

export const title = "Save and resume";

export default function QuizPlayerResumeExample() {
  const [p, setP] = useState<Pick<QuizProgress, "index" | "locked">>({ index: 0, locked: [] });
  return (
    <div className="w-full max-w-[600px] p-2 sm:p-4">
      <QuizPlayer quiz={SHORT_QUIZ} storageKey="some-uiux:quiz-player-demo" passPercent={70} onProgress={(x) => setP(x)} />
      <p className="mt-3 text-center font-mono text-xs text-muted-foreground" aria-live="polite">
        {p.locked.length} answered, on question {p.index + 1}. Reload to resume.
      </p>
    </div>
  );
}
