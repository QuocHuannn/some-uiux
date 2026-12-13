"use client";

import { AnnotationQueue } from "@/components/ui/some-uiux/annotation-queue/annotation-queue";
import { CRITERIA } from "../demo";

export const title = "Empty queue";

export default function EmptyQueue() {
  return <AnnotationQueue items={[]} criteria={CRITERIA} className="h-64" empty="Nothing waits for a label. New traces land here when a rule sends them." />;
}
