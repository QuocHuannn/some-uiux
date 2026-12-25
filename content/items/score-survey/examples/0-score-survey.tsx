"use client";

import { ScoreSurvey } from "@/components/ui/some-uiux/score-survey/score-survey";

export const title = "Score Survey";
export const flush = true;

export default function ScoreSurveyExample() {
  return (
    <div className="mx-auto flex min-h-[400px] w-full max-w-md items-start px-3 py-6 sm:py-10">
      <ScoreSurvey
        question="Would you tell a friend to stay with us?"
        description="Room 4, three nights, checked out this morning."
        low="Not at all"
        high="I already have"
        followUps={[
          { upTo: 6, question: "What should we put right first?", placeholder: "The room, the noise, the breakfast" },
          { upTo: 8, question: "What was missing for a ten?" },
          { upTo: 10, question: "What would you tell them about?", placeholder: "We may quote this, without your name" },
        ]}
        thanks={({ score }) => (score <= 6 ? "Thank you. Marta, who runs the house, reads this today and will write to you." : "Thank you. We pinned it up in the kitchen.")}
        onSubmit={() => new Promise((r) => setTimeout(r, 900))}
      />
    </div>
  );
}
