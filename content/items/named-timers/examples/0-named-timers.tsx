"use client";

import { NamedTimers } from "@/components/ui/some-uiux/named-timers/named-timers";

export const title = "Named Timers";
export const flush = true;

export default function NamedTimersExample() {
  return (
    <div className="mx-auto flex min-h-[480px] w-full max-w-lg items-start px-3 py-6 sm:py-10">
      <NamedTimers
        title="Saturday at home"
        storageKey="su:timers-home"
        defaultTimers={[
          { label: "Washing machine", minutes: 47, gone: 29 },
          { label: "Bread in the oven", minutes: 35, gone: 4 },
        ]}
      />
    </div>
  );
}
