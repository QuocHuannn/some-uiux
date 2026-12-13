"use client";

import { MemphisPattern } from "@/components/ui/some-uiux/memphis-pattern/memphis-pattern";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Success card";
export const flush = true;

export default function MemphisSuccessCardExample() {
  return (
    <div className="px-4 py-10 sm:px-8">
      <MemphisPattern size={0.6} density="high" mask="none" focus="center" seed={11} className="mx-auto max-w-lg rounded-2xl border bg-card">
        <div className="flex flex-col items-center px-6 py-12 text-center">
          <span className="grid size-10 place-items-center rounded-full border bg-background text-foreground">
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3.5 8.5 3 3 6-7" />
            </svg>
          </span>
          <h3 className="mt-4 text-[18px] font-semibold tracking-tight">support-triage is live</h3>
          <p className="mt-1.5 max-w-[34ch] text-pretty text-[13.5px] leading-relaxed text-muted-foreground">It answered 14 test tickets in 2 minutes for $0.09. New tickets go to it from now on.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button size="sm">Open the agent</Button>
            <Button size="sm" variant="secondary">
              Invite your team
            </Button>
          </div>
        </div>
      </MemphisPattern>
    </div>
  );
}
