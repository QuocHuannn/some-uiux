"use client";

import { AnnotationQueue } from "@/components/ui/some-uiux/annotation-queue/annotation-queue";
import { REVIEW_CRITERIA, REVIEW_ITEMS } from "../demo";

export const title = "Your own rubric";

export default function YourOwnRubric() {
  return <AnnotationQueue title="Agent changes to review" items={REVIEW_ITEMS} criteria={REVIEW_CRITERIA} className="h-[34rem]" />;
}
