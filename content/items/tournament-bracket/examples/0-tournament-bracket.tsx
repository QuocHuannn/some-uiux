"use client";

import { useState } from "react";
import { TournamentBracket, type BracketResults, type BracketTeam } from "@/components/ui/some-uiux/tournament-bracket/tournament-bracket";

export const title = "Tournament Bracket";
export const flush = true;

const CLUBS: BracketTeam[] = [
  { id: "holm", name: "Holm Rovers", detail: "Won the cup last year" },
  { id: "saltbay", name: "Salt Bay United" },
  { id: "kirk", name: "Kirkfield" },
  { id: "marsh", name: "Marsh Lane" },
  { id: "tern", name: "Tern Athletic" },
  { id: "quarry", name: "Quarry Town" },
  { id: "north", name: "Northgate" },
  { id: "mill", name: "Millers" },
  { id: "ferry", name: "Ferry Road" },
  { id: "abbey", name: "Abbey Wanderers" },
  { id: "dale", name: "Upper Dale" },
  { id: "fen", name: "Fen Street" },
];
const RESULTS: BracketResults = {
  "W1-2": { a: 1, b: 3 },
  "W1-4": { a: 2, b: 0 },
  "W1-6": { a: 1, b: 1, winner: "b" },
  "W1-8": { a: 4, b: 2 },
  "W2-1": { a: 2, b: 1 },
  "W2-2": { a: 0, b: 1 },
  "W2-3": { a: 3, b: 0 },
  "W2-4": { a: 1, b: 1, live: true },
};
const PLACES = {
  "W1-2": "Pitch 1",
  "W1-4": "Pitch 2",
  "W1-6": "Pitch 3",
  "W1-8": "Pitch 1",
  "W2-1": "Pitch 1",
  "W2-2": "Pitch 2",
  "W2-3": "Pitch 3",
  "W2-4": "Pitch 1",
  "W3-1": "Sun 11:00",
  "W3-2": "Sun 12:30",
  T: "Sun 14:30",
  F: "Sun 16:00",
};

export default function TournamentBracketExample() {
  const [results, setResults] = useState(RESULTS);
  return (
    <div className="mx-auto w-full max-w-[1120px] p-3 sm:p-6">
      <div className="mb-4 px-1">
        <h2 className="text-lg font-semibold tracking-tight">Harbour Cup</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">Twelve clubs, one weekend. Point at a club to see its way, or enter the score of a match.</p>
      </div>
      <TournamentBracket label="Harbour Cup" teams={CLUBS} thirdPlace results={results} onResultsChange={setResults} schedule={PLACES} />
    </div>
  );
}
