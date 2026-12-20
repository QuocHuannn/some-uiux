"use client";

import { VideoSteps } from "@/components/ui/some-uiux/video-steps/video-steps";
import { SETUP_LENGTH, SETUP_STEPS, SetupScene } from "./demo-data";

export const title = "Video steps";

export default function VideoStepsExample() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-8">
      <h3 className="mb-1 text-[15px] font-semibold">A shared inbox in four steps</h3>
      <p className="mb-5 text-[13px] text-muted-foreground">Watch it run, or click a step to jump there.</p>
      <VideoSteps steps={SETUP_STEPS} scene={SetupScene} duration={SETUP_LENGTH} clipLabel="An animated walkthrough of setting up a shared inbox: connecting the address, inviting three teammates, adding a refund rule and answering a customer together." />
    </div>
  );
}
