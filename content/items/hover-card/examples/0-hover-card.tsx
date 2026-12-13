"use client";

import { HoverCard } from "@/components/ui/some-uiux/hover-card";
import { Button } from "@/components/ui/some-uiux/button";
import { Avatar } from "@/components/ui/some-uiux/avatar";

export const title = "Hover Card";
export const flush = true;

const LINK = "whitespace-nowrap rounded-[3px] font-medium text-foreground underline decoration-foreground/25 underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default function HoverCardExample() {
  return (
    <div className="mx-auto grid w-full max-w-[480px] gap-[53px] px-4 py-10 text-[15px] leading-6 text-muted-foreground">
      <p>
        The release was drafted by{" "}
        <HoverCard
          inline
          trigger={<a href="#mira" className={LINK} onClick={(e) => e.preventDefault()}>@mira-okafor</a>}
        >
          <div className="flex items-center gap-3 p-3 text-[13px]">
            <Avatar label="Mira Okafor" size="md" shape="circle" decorative />
            <div className="grid leading-tight">
              <strong className="font-medium text-foreground">Mira Okafor</strong>
              <span className="text-muted-foreground">Release manager</span>
            </div>
          </div>
        </HoverCard>{" "}
        and checked against{" "}
        <HoverCard
          inline
          trigger={<a href="#run-482" className={LINK} onClick={(e) => e.preventDefault()}>run #482</a>}
        >
          <div className="grid gap-1 p-3 text-[13px]">
            <strong className="font-medium text-foreground">Run #482</strong>
            <span className="text-muted-foreground">Passed in 4m 12s, 38 steps.</span>
          </div>
        </HoverCard>
        .
      </p>
      <p>
        Needs a decision from the board:{" "}
        <HoverCard
          inline
          interactive
          label="Decision 14"
          trigger={<a href="#decision-14" className={LINK} onClick={(e) => e.preventDefault()}>decision 14</a>}
        >
          <div className="grid gap-2 p-3 text-[13px]">
            <strong className="font-medium text-foreground">Decision 14</strong>
            <span className="text-muted-foreground">Ship the new planner to all workspaces on Monday.</span>
            <div className="flex gap-2">
              <Button size="sm">Approve</Button>
              <Button size="sm" variant="secondary">Defer</Button>
            </div>
          </div>
        </HoverCard>
        . Focus the link and press Tab to reach its buttons.
      </p>
    </div>
  );
}
