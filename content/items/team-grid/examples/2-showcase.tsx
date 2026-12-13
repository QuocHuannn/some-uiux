"use client";

import { useState } from "react";
import type { TeamMember } from "@/components/ui/some-uiux/blocks/marketing/team-grid";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { TeamShowcase, type TeamShowcaseVariant } from "@/components/ui/some-uiux/blocks/marketing/team-showcase";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Showcase";
export const flush = true;

/** Fictional people; portraits are self-hosted in /demo/team (see SOURCES.txt there). */
const face = (n: string) => `/demo/team/${n}.${n === "chidi-okafor" || n === "dana-weiss" ? "svg" : "jpg"}`;

const MEMBERS: TeamMember[] = [
  { name: "Ada Park", role: "Founder, Engineering", meta: "Seoul", avatar: face("ada-park"), bio: "Builds the agent runtime and keeps the board fast with a thousand runs on screen.", links: [{ href: "ada@northwind.example" }, { href: "https://discord.gg/" }, { href: "https://github.com/" }] },
  { name: "Bruno Costa", role: "Design", meta: "Lisbon", avatar: face("bruno-costa"), bio: "Draws every component twice, once in light and once in dark, then checks both.", links: [{ href: "bruno@northwind.example" }, { href: "https://github.com/" }] },
  { name: "Chidi Okafor", role: "Developer relations", meta: "Lagos", avatar: face("chidi-okafor"), bio: "Writes the docs, answers the forum and turns the best questions into examples.", links: [{ href: "chidi@northwind.example" }, { href: "https://github.com/" }] },
  { name: "Dana Weiss", role: "Support", meta: "Berlin", avatar: face("dana-weiss"), bio: "Reads every ticket and files the bug before a second customer finds it.", links: [{ href: "dana@northwind.example" }, { href: "https://github.com/" }] },
  { name: "Emeka Nwosu", role: "Infrastructure", meta: "Remote", avatar: face("emeka-nwosu"), bio: "Keeps the runners boring, the highest compliment infrastructure can get.", links: [{ href: "emeka@northwind.example" }, { href: "https://github.com/" }] },
  { name: "Freya Holm", role: "Growth", meta: "Copenhagen", avatar: face("freya-holm"), bio: "Talks to teams about what they run on agents and writes down what is missing.", links: [{ href: "freya@northwind.example" }, { href: "https://github.com/" }] },
];

export default function TeamShowcaseExample() {
  const [variant, setVariant] = useState<TeamShowcaseVariant>("gallery");
  return (
    <>
      <TeamShowcase eyebrow="Company" title="Six people, six cities" members={MEMBERS} variant={variant} spacing="tight" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Layout">
            <SegmentedControl
              aria-label="Layout"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as TeamShowcaseVariant)}
              options={[
                { value: "gallery", label: "Gallery" },
                { value: "filmstrip", label: "Filmstrip" },
                { value: "directory", label: "Directory" },
                { value: "spotlight", label: "Spotlight" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
