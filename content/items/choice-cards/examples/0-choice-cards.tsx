"use client";

import { useState } from "react";
import { ChoiceCards, type ChoiceCardOption } from "@/components/ui/some-uiux/choice-cards/choice-cards";

export const title = "Choice Cards";

const glyph = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

const plans: ChoiceCardOption[] = [
  { value: "hobby", label: "Hobby", meta: "Free", description: "1 project, 100k tokens a month, community support." },
  { value: "pro", label: "Pro", badge: "Popular", meta: "$20 / mo", description: "Unlimited projects, 5M tokens, evals and traces." },
  { value: "team", label: "Team", meta: "$40 / seat / mo", description: "Shared workspaces, roles, audit log and SSO." },
];

const uses: ChoiceCardOption[] = [
  { value: "support", label: "Support agent", description: "Answer tickets from your help centre.", icon: glyph("M2.75 4.25h10.5v6.5h-6l-3 2.5v-2.5h-1.5z") },
  { value: "coding", label: "Coding assistant", description: "Review pull requests and fix tests.", icon: glyph("M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5") },
  { value: "research", label: "Research", description: "Read sources and write cited briefs.", icon: glyph("M7 2.75a4.25 4.25 0 1 0 0 8.5 4.25 4.25 0 0 0 0-8.5zM10.25 10.25 13.5 13.5") },
  { value: "data", label: "Data extraction", description: "Pull fields out of PDFs and emails.", icon: glyph("M3 2.75h7l3 3v7.5H3zM5.5 8.5h5M5.5 11h3") },
  { value: "voice", label: "Voice agent", description: "Take calls and book appointments.", icon: glyph("M8 2.25a2 2 0 0 0-2 2v3.5a2 2 0 0 0 4 0v-3.5a2 2 0 0 0-2-2zM4 7.5a4 4 0 0 0 8 0M8 11.5v2.25") },
  { value: "other", label: "Something else", description: "Tell us later in settings.", icon: glyph("M4 8h.01M8 8h.01M12 8h.01") },
];

const regions: ChoiceCardOption[] = [
  { value: "us-east", label: "US East", meta: "28 ms" },
  { value: "eu-central", label: "EU Central", meta: "41 ms" },
  { value: "ap-southeast", label: "Asia Pacific", meta: "96 ms" },
  { value: "sa-east", label: "South America", meta: "Soon", disabled: true },
];

export default function ChoiceCardsExample() {
  const [plan, setPlan] = useState("pro");
  const [picked, setPicked] = useState<string[]>(["support"]);
  return (
    <div className="grid gap-8">
      <ChoiceCards legend="Plan" description="Change or cancel at any time." columns={3} value={plan} onValueChange={setPlan} options={plans} />
      <ChoiceCards
        legend="What will you build first?"
        type="multiple"
        layout="tile"
        columns={3}
        max={3}
        value={picked}
        onValueChange={setPicked}
        options={uses}
        error={picked.length === 0 ? "Pick at least one so we can suggest a template." : undefined}
      />
      <ChoiceCards legend="Region" size="sm" columns={4} defaultValue="eu-central" options={regions} name="region" />
    </div>
  );
}
