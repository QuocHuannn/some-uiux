"use client";

import { RunReplayStage } from "@/components/ui/some-uiux/run-replay-stage/run-replay-stage";
import { RUN } from "../data";

export const title = "Still frames";

export default function StillFramesExample() {
  // What phones, short screens and reduced motion get, and what renders before JavaScript.
  return <RunReplayStage layout="frames" as="h3" run={RUN} className="py-4" />;
}
