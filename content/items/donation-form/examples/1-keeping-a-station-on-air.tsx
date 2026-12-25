"use client";

import { DonationForm } from "@/components/ui/some-uiux/donation-form/donation-form";

export const title = "Keeping a station on air";
export const flush = true;

const later = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function KeepingAStationOnAirExample() {
  return (
    <div className="mx-auto flex min-h-[480px] w-full max-w-md items-start px-3 py-6 sm:py-10">
      <DonationForm
        title="Keep Harbour FM on the air"
        description="No adverts, no owner. 640 listeners pay for the mast and the electricity."
        recipient="Harbour FM"
        amounts={{ monthly: [300, 600, 1200] }}
        units={[
          { cost: 150, one: "hour on air", many: "hours on air" },
          { cost: 900, one: "live outside broadcast", many: "live outside broadcasts" },
        ]}
        fee={{ rate: 0.012, fixed: 20 }}
        min={100}
        currency="GBP"
        locale="en-GB"
        monthlyNote="Taken on the 1st. Write to us and it stops the same day."
        thanks={(g) => `You are one of us now. The first £${(g.charge / 100).toFixed(2)} is taken on the 1st.`}
        onSubmit={() => later(900)}
      />
    </div>
  );
}
