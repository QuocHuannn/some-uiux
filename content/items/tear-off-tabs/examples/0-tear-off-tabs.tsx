"use client";

import { TearOffTabs } from "@/components/ui/some-uiux/tear-off-tabs/tear-off-tabs";

export const title = "Tear-off Tabs";
export const flush = true;

const later = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function TearOffTabsExample() {
  return (
    <div className="mx-auto flex min-h-[520px] w-full max-w-sm items-start px-4 py-6 sm:py-10">
      <TearOffTabs onTake={() => later(700)} onReturn={() => later(500)} />
    </div>
  );
}
