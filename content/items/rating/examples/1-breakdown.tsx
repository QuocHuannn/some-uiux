"use client";

import { useState } from "react";
import { Rating, RatingBreakdown } from "@/components/ui/some-uiux/rating/rating";

export const title = "Breakdown";

/** Votes from one star to five. */
const COUNTS = [11, 7, 26, 94, 233];

const REVIEWS = [
  { who: "Tomás", score: 5, text: "Packed flat, built in twenty minutes, and the drawer runners are silent." },
  { who: "Ama", score: 4, text: "Solid desk. The cable tray is a little shallow for a power strip." },
  { who: "Lin", score: 5, text: "Second one I've bought. The oak finish matches the shelves perfectly." },
  { who: "Rhys", score: 3, text: "Good once assembled, but two screws were missing from the bag." },
  { who: "Priya", score: 1, text: "Arrived with a cracked leg. Support sent a new one within a week." },
  { who: "Jonas", score: 4, text: "Sturdy and roomy. I wish it came in a standing height." },
];

export default function RatingBreakdownExample() {
  const [score, setScore] = useState<number | null>(null);
  const shown = score === null ? REVIEWS : REVIEWS.filter((r) => r.score === score);
  return (
    <div className="grid place-items-center px-4 py-8 sm:py-10">
      <section aria-labelledby="rb-title" className="grid w-full max-w-xl gap-5 rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <h3 id="rb-title" className="text-[14px] font-medium">
          Reviews of the Alder writing desk
        </h3>
        <RatingBreakdown counts={COUNTS} selected={score} onScoreSelect={setScore} label="Filter reviews by score" />
        <div className="grid gap-3 border-t border-border pt-4">
          <p aria-live="polite" className="text-[12.5px] text-muted-foreground">
            {score === null ? `Showing all ${REVIEWS.length} recent reviews.` : `Showing ${shown.length} recent ${score}-star ${shown.length === 1 ? "review" : "reviews"}. Press the row again to show all.`}
          </p>
          <ul className="grid gap-3">
            {shown.length === 0 && <li className="text-[13px] text-muted-foreground">No recent reviews with this score.</li>}
            {shown.map((r) => (
              <li key={r.who} className="grid gap-1">
                <div className="flex items-center gap-2">
                  <Rating readOnly value={r.score} size="sm" aria-label={r.who} />
                  <span className="text-[13px] font-medium">{r.who}</span>
                </div>
                <p className="text-[13px] leading-relaxed text-muted-foreground">{r.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
