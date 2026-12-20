"use client";

import { Consequences } from "@/components/ui/some-uiux/consequences/consequences";

export const title = "Plan change";

/** A downgrade read back as changes rather than deletions. */
export default function PlanChangeExample() {
  return (
    <div className="mx-auto grid w-full max-w-[460px] px-4 py-10">
      <Consequences
        title="Moving to the Starter plan changes"
        items={[
          { label: "Plan", from: "Studio", to: "Starter" },
          { label: "Monthly price", from: "$48", to: "$12" },
          { label: "Seats", from: "10", to: "3", description: "Choose who keeps a seat; the others become viewers." },
          { label: "Storage", from: "500 GB", to: "50 GB", description: "You are using 61 GB. Uploads stop until you are under 50 GB." },
          { label: "Projects over the limit become read-only", count: 9, names: ["Harbour flats", "Orchard school", "Quay bridge", "Mill House", "Corn exchange", "Ferry terminal", "Town hall annex", "Weir cottage", "Bandstand"] },
        ]}
        limit={4}
      />
    </div>
  );
}
