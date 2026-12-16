"use client";

import { JourneyFlow } from "@/components/ui/some-uiux/journey-flow/journey-flow";
import { LINKS, NODES, SEGMENTS, STAGES } from "./demo-data";

export const title = "Journey Flow";

export default function JourneyFlowExample() {
  return (
    <div className="mx-auto w-full max-w-[1000px] p-4 sm:p-6">
      <JourneyFlow stages={STAGES} nodes={NODES} links={LINKS} segments={SEGMENTS} unit="visitors" title="From first visit to subscription" />
    </div>
  );
}
