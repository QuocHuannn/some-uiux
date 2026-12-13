"use client";

import { useState } from "react";
import { TeamSwitcher, type Team, type TeamInvite } from "@/components/ui/some-uiux/team-switcher/team-switcher";

export const title = "Team Switcher";
export const flush = true;

const TEAMS: Team[] = [
  { id: "northwind", name: "Northwind", plan: "Pro", role: "Owner", members: 14, swatch: "linear-gradient(135deg, #6366f1, #8b5cf6)" },
  { id: "brightline", name: "Brightline Studio", plan: "Team", role: "Admin", members: 42 },
  { id: "kestrel", name: "Kestrel Labs", plan: "Free", role: "Member", members: 3, swatch: "#0f766e" },
  { id: "personal", name: "Personal", description: "Just you" },
];

const INVITES: TeamInvite[] = [{ id: "inv-juniper", team: { id: "juniper", name: "Juniper Labs", plan: "Pro", members: 9 }, invitedBy: "Linh Tran", role: "Editor" }];

export default function TeamSwitcherExample() {
  const [team, setTeam] = useState("northwind");
  const [teams, setTeams] = useState(TEAMS);
  const [invites, setInvites] = useState(INVITES);
  return (
    <div className="flex min-h-[22rem] items-start justify-center px-4 py-10">
      <div className="w-full max-w-[260px]">
        <TeamSwitcher
          teams={teams}
          value={team}
          onChange={setTeam}
          invites={invites}
          onAcceptInvite={(id) =>
            // A returned promise keeps the row's spinner until it settles.
            new Promise<void>((done) =>
              setTimeout(() => {
                const invite = invites.find((i) => i.id === id);
                if (invite) {
                  setTeams((t) => [...t, { ...invite.team, role: invite.role }]);
                  setTeam(invite.team.id);
                }
                setInvites((list) => list.filter((i) => i.id !== id));
                done();
              }, 700),
            )
          }
          onCreate={() => {}}
          createLabel="Create team"
        />
      </div>
    </div>
  );
}
