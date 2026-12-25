"use client";

import { RsvpForm } from "@/components/ui/some-uiux/rsvp-form/rsvp-form";

export const title = "RSVP Form";
export const flush = true;

const later = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function RsvpFormExample() {
  return (
    <div className="mx-auto flex min-h-[480px] w-full max-w-2xl items-start px-3 py-6 sm:py-10">
      <RsvpForm onSubmit={() => later(1000)} />
    </div>
  );
}
