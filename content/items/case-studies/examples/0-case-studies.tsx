"use client";

import { CaseStudies } from "@/components/ui/some-uiux/case-studies/case-studies";
import { STORIES } from "./_data";

export const title = "Case studies";
export const flush = true;

export default function CaseStudiesExample() {
  return (
    <CaseStudies
      eyebrow="Customers"
      title="Teams that put agents in production"
      lead="How support, operations and finance teams run agents on real work, and what changed when they did."
      stories={STORIES}
      action={{ label: "All customer stories", href: "#stories" }}
    />
  );
}
