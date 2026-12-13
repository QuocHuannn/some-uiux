"use client";

import { TestResults } from "@/components/ui/some-uiux/test-results/test-results";

export const title = "Empty";

export default function EmptyExample() {
  return (
    <div className="mx-auto w-full max-w-[560px] py-4">
      <TestResults suites={[]} command="bun test" />
    </div>
  );
}
