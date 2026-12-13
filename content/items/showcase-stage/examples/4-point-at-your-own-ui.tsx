"use client";

import { ShowcaseStage } from "@/components/ui/some-uiux/illustrations/showcase-stage/showcase-stage";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Point at your own UI";

export default function PointAtYourOwnUiExample() {
  return (
    <div className="w-full px-4 py-10 sm:px-8 sm:py-14">
      <ShowcaseStage
        label="Invite card, with notes"
        comments={[
          { target: "Seats", text: "Seats left on the plan, updated live" },
          { target: "Invite", text: "One click sends the invite email" },
        ]}
      >
        <div className="mx-auto flex w-[20rem] max-w-full flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground shadow-xs">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[14px] font-semibold">Invite to Harbor Ops</p>
            <span data-inspect="Seats" className="inline-flex h-5 items-center rounded-[5px] bg-muted px-1.5 text-[11px] font-medium whitespace-nowrap tabular-nums text-muted-foreground">
              3 seats left
            </span>
          </div>
          <p className="text-[13px] text-muted-foreground">They join as editors and see every run in this workspace.</p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm">Copy link</Button>
            <Button size="sm" data-inspect="Invite">Send invite</Button>
          </div>
        </div>
      </ShowcaseStage>
    </div>
  );
}
