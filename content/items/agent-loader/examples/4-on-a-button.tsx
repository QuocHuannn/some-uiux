"use client";

import { AgentLoader } from "@/components/ui/some-uiux/agent-loader/agent-loader";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "On a button";
export const flush = true;

export default function OnAButtonExample() {
  return (
    <div className="flex flex-wrap items-center gap-2.5 px-9 py-12">
      <Button variant="secondary" className="px-[15px]" aria-busy>
        <AgentLoader phase="search" label="Searching…" shimmer={false} className="gap-2.5 [&>span:not([data-knal])]:text-foreground [&>span:not([data-knal])_span]:font-medium [&>span:not([data-knal])_span]:text-foreground [&>span:not([data-knal])_span]:opacity-100!" />
      </Button>
      <Button variant="secondary" className="px-[15px]">
        <AgentLoader phase="wait" label="Waiting for approval" className="gap-2.5 [&>span:not([data-knal])]:text-foreground [&>span:not([data-knal])_span]:font-medium [&>span:not([data-knal])_span]:text-foreground [&>span:not([data-knal])_span]:opacity-100!" />
      </Button>
      <Button variant="secondary" className="px-[15px]">
        <AgentLoader phase="done" label="Sent" className="gap-2.5 [&>span:not([data-knal])]:text-foreground [&>span:not([data-knal])_span]:font-medium [&>span:not([data-knal])_span]:text-foreground [&>span:not([data-knal])_span]:opacity-100!" />
      </Button>
    </div>
  );
}
