"use client";

import { TrustSection } from "@/components/ui/some-uiux/trust-section/trust-section";
import { STANDARDS } from "./_data";

export const title = "Strip";
export const flush = true;

export default function TrustStripExample() {
  return <TrustSection variant="strip" spacing="tight" lead="Independently audited. Your data never trains a model." standards={STANDARDS} action={{ label: "See how we keep data safe", href: "#trust" }} />;
}
