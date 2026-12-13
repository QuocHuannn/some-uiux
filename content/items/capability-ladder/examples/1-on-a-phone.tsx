"use client";

import { CapabilityLadder } from "@/components/ui/some-uiux/capability-ladder/capability-ladder";
import { GAPS } from "./0-capability-ladder";

export const title = "On a phone";

export default function CapabilityLadderPhone() {
  return (
    <div className="mx-auto w-full max-w-[390px]">
      <CapabilityLadder gaps={GAPS} defaultOpen={["contracts"]} />
    </div>
  );
}
