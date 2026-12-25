"use client";

import { ScoreSurvey } from "@/components/ui/some-uiux/score-survey/score-survey";

export const title = "Sending a parcel back";
export const flush = true;

export default function SendingAParcelBackExample() {
  return (
    <div className="mx-auto flex min-h-[480px] w-full max-w-sm items-start px-3 py-6 sm:py-10">
      <ScoreSurvey
        look="arc"
        question="How easy was it to send your boots back?"
        words={["Very hard", "Hard", "Fine", "Easy", "Very easy"]}
        low="Very hard"
        high="Very easy"
        followUps={[{ upTo: 2, question: "Where did you get stuck?", placeholder: "Printing the label, finding a drop-off, waiting for the money" }]}
        thanks="Thank you. Your €74.00 is on its way back and takes about three days."
        onSubmit={() => new Promise((r) => setTimeout(r, 900))}
      />
    </div>
  );
}
