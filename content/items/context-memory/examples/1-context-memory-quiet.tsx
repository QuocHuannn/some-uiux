"use client";

import { ContextMemory } from "@/components/ui/some-uiux/illustrations/context-memory";

export const title = "Quiet and wide";
export const flush = true;

export default function ContextMemoryWideExample() {
  return (
    <div className="grid w-full gap-6 p-6 sm:p-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
      <ContextMemory quiet />
      <div className="rounded-2xl border bg-card p-4">
        <ContextMemory />
      </div>
    </div>
  );
}
