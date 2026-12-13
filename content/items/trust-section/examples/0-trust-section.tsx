"use client";

import { TrustSection } from "@/components/ui/some-uiux/trust-section/trust-section";
import { POINTS, STANDARDS } from "./_data";

export const title = "Trust section";
export const flush = true;

export default function TrustSectionExample() {
  return (
    <TrustSection
      eyebrow="Security"
      title="Built for teams with a security review"
      lead="Agents touch real systems, so we treat every call as something an auditor will ask about."
      standards={STANDARDS}
      points={POINTS}
      action={{ label: "Visit the trust center", href: "#trust" }}
    />
  );
}
