"use client";

import { useState } from "react";
import { TeamSwitcher, type Team } from "@/components/ui/some-uiux/team-switcher/team-switcher";

export const title = "Rail and list";
export const flush = true;

const TEAMS: Team[] = [
  { id: "northwind", name: "Northwind", plan: "Pro", role: "Owner", members: 14, swatch: "linear-gradient(135deg, #6366f1, #8b5cf6)" },
  { id: "brightline", name: "Brightline Studio", plan: "Team", role: "Admin", members: 42 },
  { id: "kestrel", name: "Kestrel Labs", plan: "Free", role: "Member", members: 3, swatch: "#0f766e" },
];

export default function TeamSwitcherRailExample() {
  const [team, setTeam] = useState("brightline");
  return (
    <div className="flex flex-col items-start gap-8 px-6 py-10 sm:flex-row">
      {/* Mark only, for an icon rail: the team's name is the trigger's label and tooltip. */}
      <div className="flex flex-col items-center gap-2 rounded-xl border bg-card p-2">
        <TeamSwitcher teams={TEAMS} value={team} onChange={setTeam} collapsed shortcuts={false} />
      </div>
      {/* The list open in the flow, as a radiogroup: a settings page or a wide panel. */}
      <div className="w-full max-w-[300px]">
        <TeamSwitcher teams={TEAMS} value={team} onChange={setTeam} expanded shortcuts={false} label="Current team" />
      </div>
    </div>
  );
}
