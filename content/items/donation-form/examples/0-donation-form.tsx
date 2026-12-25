"use client";

import { DonationForm } from "@/components/ui/some-uiux/donation-form/donation-form";

export const title = "Donation Form";
export const flush = true;

const later = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function DonationFormExample() {
  return (
    <div className="mx-auto flex min-h-[480px] w-full max-w-md items-start px-3 py-6 sm:py-10">
      <DonationForm onSubmit={() => later(1100)} />
    </div>
  );
}
