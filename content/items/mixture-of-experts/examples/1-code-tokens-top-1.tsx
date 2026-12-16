"use client";

import { Braces, Hash, Quote, Type } from "lucide-react";
import { MixtureOfExperts, type MoeExpert } from "@/components/ui/some-uiux/mixture-of-experts/mixture-of-experts";

export const title = "Code tokens, top 1";

const EXPERTS: MoeExpert[] = [
  { name: "Syntax", handles: "Keywords and brackets", icon: <Braces /> },
  { name: "Numbers", handles: "Literals and operators", icon: <Hash /> },
  { name: "Names", handles: "Variables and functions", icon: <Type /> },
  { name: "Strings", handles: "Quoted text", icon: <Quote /> },
];

export default function MixtureOfExpertsCodeTokens() {
  return (
    <MixtureOfExperts
      className="mx-auto"
      label="Expert routing for a line of code"
      experts={EXPERTS}
      defaultTopK={1}
      capacityFactor={Infinity}
      parameters={{ total: 96, shared: 4, perExpert: 18 }}
      tokens={[
        { text: "if", scores: [0.82, 0.03, 0.12, 0.03] },
        { text: " (", scores: [0.7, 0.05, 0.05, 0.2] },
        { text: "retries", scores: [0.08, 0.1, 0.8, 0.02] },
        { text: " >", scores: [0.35, 0.6, 0.03, 0.02] },
        { text: " 3", scores: [0.03, 0.92, 0.03, 0.02] },
        { text: ")", scores: [0.86, 0.04, 0.05, 0.05] },
        { text: " throw", scores: [0.72, 0.02, 0.24, 0.02] },
        { text: " new", scores: [0.66, 0.02, 0.3, 0.02] },
        { text: " Error", scores: [0.2, 0.02, 0.76, 0.02] },
        { text: "(\"", scores: [0.45, 0.02, 0.03, 0.5] },
        { text: "stuck", scores: [0.03, 0.02, 0.12, 0.83] },
        { text: "\")", scores: [0.52, 0.02, 0.03, 0.43] },
      ]}
    />
  );
}
