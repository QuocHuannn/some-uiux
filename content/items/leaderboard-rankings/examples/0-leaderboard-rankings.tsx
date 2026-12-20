"use client";

import { useMemo, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { LeaderboardRankings, type RankingEntry } from "@/components/ui/some-uiux/leaderboard-rankings/leaderboard-rankings";
import { rankEntries } from "@/components/ui/some-uiux/leaderboard-podium/leaderboard-podium";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Leaderboard Rankings";
export const flush = true;

/** A cycling club's distance this month, in km, made up: [name, Monday's km, Thursday's km, last month's rank (0 = new)]. */
const CLUB: [string, number, number, number][] = [
  ["Ines Duarte", 412, 455, 2],
  ["Kwame Asante", 398, 431, 1],
  ["Yuki Hoshino", 377, 470, 4],
  ["Leila Haddad", 351, 362, 3],
  ["Oskar Brandt", 334, 349, 7],
  ["Priya Raman", 320, 333, 5],
  ["Mateo Silva", 302, 340, 0],
  ["Ana Kovač", 296, 300, 6],
  ["Dev Malhotra", 281, 290, 11],
  ["Freya Olsen", 274, 283, 8],
  ["Samir Nasser", 262, 262, 10],
  ["Lucía Ortega", 255, 270, 9],
  ["Tariq Bello", 241, 251, 15],
  ["You", 233, 279, 14],
  ["Hiroshi Ito", 229, 236, 12],
  ["Nadia Petrova", 220, 224, 13],
  ["Ewan Price", 208, 219, 0],
  ["Zainab Musa", 197, 205, 16],
  ["Callum Reid", 185, 190, 18],
  ["Marta Nowak", 172, 181, 17],
  ["Jonas Weber", 160, 168, 19],
  ["Amara Obi", 151, 151, 20],
  ["Rafael Costa", 139, 147, 22],
  ["Sofia Rossi", 124, 129, 21],
];

const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;

const DAYS = [
  { value: "mon", label: "Monday" },
  { value: "thu", label: "Thursday" },
];
const BOX = [
  { value: "scroll", label: "Scroll box" },
  { value: "full", label: "Full height" },
];
const YOU = [
  { value: "mid", label: "Mid-table" },
  { value: "top", label: "Near the top" },
  { value: "off", label: "Signed out" },
];

export default function LeaderboardRankingsExample() {
  const [day, setDay] = useState("mon");
  const [box, setBox] = useState("scroll");
  const [you, setYou] = useState("mid");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const entries = useMemo<RankingEntry[]>(
    () =>
      CLUB.map(([name, mon, thu, last], i) => {
        const id = name === "You" ? "me" : `r${i}`;
        // "Near the top": the same rider with a stronger month.
        const boost = id === "me" && you === "top" ? 150 : 0;
        return { id, name: name === "You" ? "Noor Abbas" : name, value: (day === "mon" ? mon : thu) + boost, previousRank: last === 0 ? null : id === "me" && you === "top" ? 4 : last, note: i % 5 === 1 ? "Ride leader" : undefined };
      }),
    [day, you],
  );
  // The line follows the current standings, so it never contradicts the list after a change.
  const picked = pickedId ? (rankEntries(entries).find((e) => e.id === pickedId) ?? null) : null;
  return (
    <div className="mx-auto grid w-full max-w-[520px] gap-3 px-4 py-8">
      <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
        <div className="mb-2 flex items-baseline justify-between gap-3 px-2.5">
          <p className="text-[13px] font-medium">December distance</p>
          <p className="text-[12px] text-muted-foreground">km · vs November</p>
        </div>
        <LeaderboardRankings label="December distance" entries={entries} unit="km" you={you === "off" ? undefined : "me"} top={5} around={1} maxHeight={box === "scroll" ? 360 : undefined} onSelect={(e) => setPickedId(e.id)} />
        <p className="mt-2 min-h-5 px-2.5 text-[12.5px] text-muted-foreground">{picked ? `${picked.name}: ${ordinal(picked.rank)} with ${picked.value} km. A profile would open here.` : "Pick a rider to open their profile."}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Standings">
            <SegmentedControl aria-label="Standings" size="sm" options={DAYS} value={day} onValueChange={setDay} />
          </PanelRow>
          <PanelRow label="Your place">
            <SegmentedControl aria-label="Your place" size="sm" options={YOU} value={you} onValueChange={setYou} />
          </PanelRow>
          <PanelRow label="Height">
            <SegmentedControl aria-label="Height" size="sm" options={BOX} value={box} onValueChange={setBox} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
