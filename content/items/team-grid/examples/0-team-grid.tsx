"use client";

import { useState } from "react";
import { TeamGrid, type TeamMember } from "@/components/ui/some-uiux/blocks/marketing/team-grid";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Team Grid";
export const flush = true;

const MEMBERS: TeamMember[] = [
  { name: "Ada Park", role: "Founder, Engineering", meta: "Seoul", bio: "Builds the agent runtime and keeps the board fast with a thousand runs on screen.", links: [{ href: "https://discord.gg/" }, { href: "https://github.com/" }, { href: "https://www.linkedin.com/" }] },
  { name: "Bruno Costa", role: "Design", meta: "Lisbon", bio: "Draws every component twice, once in light and once in dark, then checks both.", links: [{ href: "https://github.com/" }, { href: "https://www.linkedin.com/" }] },
  { name: "Chidi Okafor", role: "Developer relations", meta: "Lagos", bio: "Writes the docs, answers the forum and turns the best questions into examples.", links: [{ href: "https://github.com/" }, { href: "https://www.linkedin.com/" }] },
  { name: "Dana Weiss", role: "Support", meta: "Berlin", bio: "Reads every ticket and files the bug before a second customer finds it.", links: [{ href: "https://github.com/" }, { href: "https://www.linkedin.com/" }] },
  { name: "Emeka Nwosu", role: "Infrastructure", meta: "Remote", bio: "Keeps the runners boring, the highest compliment infrastructure can get.", links: [{ href: "https://github.com/" }, { href: "https://www.linkedin.com/" }] },
  { name: "Freya Holm", role: "Growth", meta: "Copenhagen", bio: "Talks to teams about what they run on agents and writes down what is missing.", links: [{ href: "https://github.com/" }, { href: "https://www.linkedin.com/" }] },
];

export default function TeamGridExample() {
  const [variant, setVariant] = useState<"grid" | "compact">("grid");
  return (
    <>
      <TeamGrid
        eyebrow="Company"
        title="Six people, six cities"
        members={MEMBERS}
        variant={variant}
        spacing="tight"
        footer={
          <a href="#/team-grid" className="font-medium text-foreground underline-offset-2 hover:underline">
            We&apos;re hiring →
          </a>
        }
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Variant">
            <SegmentedControl
              aria-label="Variant"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as "grid" | "compact")}
              options={[
                { value: "grid", label: "Grid" },
                { value: "compact", label: "Compact" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
