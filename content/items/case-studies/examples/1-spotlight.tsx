"use client";

import { CaseStudies } from "@/components/ui/some-uiux/case-studies/case-studies";
import { STORIES } from "./_data";

export const title = "Spotlight";
export const flush = true;

export default function CaseStudiesSpotlightExample() {
  return <CaseStudies variant="spotlight" eyebrow="4,500+ teams" title="Real results from real deployments" stories={STORIES.slice(0, 2)} />;
}
