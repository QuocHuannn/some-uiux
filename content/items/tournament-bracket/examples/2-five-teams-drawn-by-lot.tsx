"use client";

import { useEffect, useState } from "react";
import { TournamentBracket, type BracketTeam } from "@/components/ui/some-uiux/tournament-bracket/tournament-bracket";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Five teams, drawn by lot";
export const flush = true;

const TEAMS: BracketTeam[] = [
  { id: "a", name: "The Night Owls" },
  { id: "b", name: "Only Here for the Crisps" },
  { id: "c", name: "Table 9" },
  { id: "d", name: "The Slightly Too Confident Librarians" },
  { id: "e", name: "Second Helpings" },
];

export default function LotExample() {
  const [teams, setTeams] = useState<BracketTeam[]>([]);
  const [draw, setDraw] = useState(0);
  // The teams come in after the page, and in the order the lot gives.
  useEffect(() => {
    const t = setTimeout(() => {
      const list = [...TEAMS];
      for (let i = draw ? list.length - 1 : 0; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j]!, list[i]!];
      }
      setTeams(list);
    }, 600);
    return () => clearTimeout(t);
  }, [draw]);
  return (
    <div className="mx-auto w-full max-w-4xl p-3 sm:p-6">
      <TournamentBracket key={draw} label="Pub quiz knockout" teams={teams} showSeeds={false} editable />
      <Button
        variant="secondary"
        className="mt-4"
        onClick={() => {
          setTeams([]);
          setDraw((d) => d + 1);
        }}
      >
        Draw again
      </Button>
    </div>
  );
}
