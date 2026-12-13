"use client";

import { RecommendationCard } from "@/components/ui/some-uiux/recommendation-card/recommendation-card";

export const title = "An alternative chosen";

export default function AlternativeChosenExample() {
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 py-4">
      <RecommendationCard
        question="When to send the launch email"
        title="Tuesday at 10:00 in each reader's time zone"
        confidence="medium"
        alternatives={[
          { id: "now", label: "Right after the launch post" },
          { id: "thursday", label: "Thursday morning" },
        ]}
        value="thursday"
        submitted
      >
        Opens were highest on Tuesday mornings over the last six sends, but the gap to Thursday is small.
      </RecommendationCard>
    </div>
  );
}
