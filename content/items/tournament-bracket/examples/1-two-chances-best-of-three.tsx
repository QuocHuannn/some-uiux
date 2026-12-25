"use client";

import { TournamentBracket, type BracketMatch, type BracketResults, type BracketTeam } from "@/components/ui/some-uiux/tournament-bracket/tournament-bracket";

export const title = "Two chances, best of three";
export const flush = true;

const PLAYERS: BracketTeam[] = [
  { id: "ines", name: "Inês Moura" },
  { id: "wen", name: "Wen Zhao" },
  { id: "jonas", name: "Jonas Falk" },
  { id: "amara", name: "Amara Diallo" },
  { id: "teo", name: "Teo Rinaldi" },
  { id: "sana", name: "Sana Iqbal" },
];
const RESULTS: BracketResults = {
  "W1-2": { a: 2, b: 1, games: [[11, 7], [8, 11], [11, 9]] },
  "W1-4": { a: 0, b: 2, games: [[9, 11], [6, 11]] },
  "W2-1": { a: 2, b: 0, games: [[11, 4], [12, 10]] },
  "W2-2": { a: 2, b: 1, games: [[7, 11], [11, 8], [11, 6]] },
  "L2-1": { a: 1, b: 0, games: [[11, 9], [5, 3]], live: true },
};
/** Everything is best of three, the finals best of five. */
const bestOf = (match: BracketMatch) => (match.side === "final" ? 5 : 3);

export default function TwoChancesExample() {
  return (
    <div className="w-full p-3 sm:p-6">
      <TournamentBracket label="Club table tennis" format="double" teams={PLAYERS} bestOf={bestOf} defaultResults={RESULTS} defaultSelected="ines" editable />
    </div>
  );
}
