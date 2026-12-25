"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { DonationForm } from "@/components/ui/some-uiux/donation-form/donation-form";

export const title = "A roof for the playgroup";
export const flush = true;

const later = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function ARoofForThePlaygroupExample() {
  const [bank, setBank] = useState("no");
  return (
    <div className="mx-auto grid min-h-[480px] w-full max-w-md content-start gap-4 px-3 py-6 sm:py-10">
      <div className="flex flex-wrap items-center gap-3 text-[13px] text-muted-foreground">
        The bank says
        <SegmentedControl aria-label="The bank says" size="sm" value={bank} onValueChange={setBank} options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }]} />
      </div>
      <DonationForm
        title="A new roof for the playgroup"
        description="The old one leaks over the reading corner."
        recipient="the roof"
        amounts={{ once: [2000, 5000, 10000, 25000] }}
        units={[{ cost: 1200, one: "roof tile", many: "roof tiles" }]}
        fee={null}
        currency="EUR"
        locale="en-IE"
        thanks="Thank you. Your name goes on the inside of a tile, if you like: just reply to the receipt."
        onSubmit={async () => {
          await later(900);
          if (bank === "no") throw new Error("Your bank said no. Nothing was taken. Another card may work.");
        }}
      />
    </div>
  );
}
