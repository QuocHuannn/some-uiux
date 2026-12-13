"use client";

import { FineTuneJob } from "@/components/ui/some-uiux/fine-tune-job/fine-tune-job";
import { FINISHED } from "../demo";

export const title = "Finished job";

export default function FinishedJob() {
  return <FineTuneJob job={FINISHED} onDeploy={() => new Promise((r) => setTimeout(r, 800))} onCompare={() => undefined} />;
}
