"use client";

import { EmptyInbox, NoAgents, NoRuns, NoTools } from "@/components/ui/some-uiux/illustrations/empty-states";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Empty States";

const btn = (label: string) => (
  <Button variant="secondary" size="sm">
    {label}
  </Button>
);

export default function EmptyStatesExample() {
  return (
    <div>
      <div className="grid gap-px overflow-hidden rounded-[12px] bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)] sm:grid-cols-2 [&>*]:bg-card">
        <NoRuns action={btn("New prompt")} />
        <EmptyInbox action={btn("View history")} />
        <NoTools action={btn("Connect a tool")} />
        <NoAgents action={btn("Add an agent")} />
      </div>
    </div>
  );
}
