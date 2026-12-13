"use client";

import { useState } from "react";
import { Careers } from "@/components/ui/some-uiux/careers/careers";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { ROLES } from "./_data";

export const title = "Careers";
export const flush = true;

export default function CareersExample() {
  const [roles, setRoles] = useState<"open" | "none">("open");
  return (
    <>
      <Careers
        eyebrow="Careers"
        title="Build the agents other teams rely on"
        lead="We're 48 people across London, Lisbon and New York, shipping the platform 3,000 companies run agents on."
        roles={roles === "open" ? ROLES : []}
        emptyAction={{ label: "Send an open application", href: "#careers/open" }}
        values={[
          { title: "Write it down", description: "Decisions live in docs, not meetings. Anyone can read why we chose what we chose." },
          { title: "Ship small, ship often", description: "Most changes reach customers the day they're merged, behind a flag if they need one." },
          { title: "Own the outcome", description: "You run what you build, from the first design review to the on-call rotation." },
          { title: "Default to kind", description: "Direct feedback, given generously, and no heroics at 2am." },
        ]}
        benefits={["Salary range on every full-time role", "Equity for every role", "28 days off plus public holidays", "€2,000 a year to learn anything", "Home office budget", "Paid parental leave, 20 weeks"]}
        process={[
          { title: "Intro call", duration: "30 min", description: "With the hiring manager: the role, the team and your questions." },
          { title: "Work sample", duration: "About 3 hours", description: "A real task from our backlog, paid, done in your own time." },
          { title: "Team day", duration: "Half a day", description: "Pair with two future teammates and meet a founder." },
          { title: "Offer", duration: "Within 3 days", description: "A written offer with the full package and a call to go through it." },
        ]}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Roles">
            <SegmentedControl
              aria-label="Roles"
              size="sm"
              value={roles}
              onValueChange={(v) => setRoles(v as "open" | "none")}
              options={[
                { value: "open", label: "8 open" },
                { value: "none", label: "None" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
