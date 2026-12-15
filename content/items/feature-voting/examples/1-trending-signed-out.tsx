"use client";

import { FeatureVoting } from "@/components/ui/some-uiux/feature-voting/feature-voting";
import { MEAL_IDEAS } from "./demo-data";

export const title = "Trending, signed out";

export default function TrendingSignedOutExample() {
  return (
    <div className="mx-auto w-full max-w-[680px] p-4 sm:p-6">
      <FeatureVoting title="What people want this week" description="Sorted by votes in the last seven days." defaultRequests={MEAL_IDEAS} defaultSort="trending" signedOutMessage="Sign in to vote or suggest an idea." />
    </div>
  );
}
