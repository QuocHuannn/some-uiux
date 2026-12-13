"use client";

import { FineTuneJob } from "@/components/ui/some-uiux/fine-tune-job/fine-tune-job";
import { FAILED } from "../demo";

export const title = "Failed job";

export default function FailedJob() {
  return <FineTuneJob job={FAILED} onRetry={() => undefined} />;
}
