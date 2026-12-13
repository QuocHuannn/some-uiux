"use client";

import { PullRequestBar } from "@/components/ui/some-uiux/pull-request-bar/pull-request-bar";
import { STATES } from "../data";

export const title = "Every state";

export default function EveryStateExample() {
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-2.5 py-4">
      {Object.entries(STATES).map(([key, { data }]) => (
        <PullRequestBar key={key} data={data} onRefresh={() => {}} />
      ))}
    </div>
  );
}
