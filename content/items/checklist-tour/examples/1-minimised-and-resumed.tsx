"use client";

import { ChecklistTour } from "@/components/ui/some-uiux/checklist-tour/checklist-tour";
import { STEPS, StudioApp } from "./0-checklist-tour";

export const title = "Minimised and resumed";
export const flush = true;

/** A returning person: one step done in an earlier session, the tour left at "Invite a co-host", the checklist tucked away. */
export default function MinimisedAndResumedExample() {
  return (
    <div className="p-3 sm:p-6">
      <StudioApp>
        <ChecklistTour title="Set up your show" steps={STEPS} defaultCompleted={["upload"]} resumeAt="cohost" defaultMinimized corner="bottom-left" announce={false} />
      </StudioApp>
    </div>
  );
}
