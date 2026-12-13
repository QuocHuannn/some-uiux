"use client";

import { ResponseStats } from "@/components/ui/some-uiux/response-stats/response-stats";

export const title = "Sample runs";

export default function SampleRunsExample() {
  return (
    <div className="mx-auto w-full max-w-[528px] py-6">
      <ResponseStats />
    </div>
  );
}
