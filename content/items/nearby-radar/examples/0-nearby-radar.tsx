"use client";

import { useState } from "react";
import { NearbyRadar, type NearbyPerson } from "@/components/ui/some-uiux/nearby-radar/nearby-radar";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Nearby Radar";
export const flush = true;

/** Little drawn faces: a backdrop, a head and a hairline of their own. */
function Face({ bg, skin, hair, cut }: { bg: string; skin: string; hair: string; cut: number }) {
  const hairs = [
    "M13 25c-1-10 6-16 13-16s14 6 13 16c-3-5-8-7-13-7s-10 2-13 7Z",
    "M12 29c-3-12 4-20 14-20 9 0 16 7 14 20-1-6-4-9-7-10-5 3-12 3-18 1-2 3-3 6-3 9Z",
    "M11 40V24c0-9 6-15 15-15s15 6 15 15v16h-5V25c-3-3-6-5-10-5s-7 2-10 5v15Z",
    "M14 22c0-8 6-13 12-13s12 5 12 13c-2-2-5-3-8-3l-2-3-2 3c-4 0-9 1-12 3Z",
  ];
  return (
    <svg viewBox="0 0 52 52" aria-hidden="true" className="size-full" style={{ background: bg }}>
      <ellipse cx="26" cy="52" rx="19" ry="12" fill={hair} opacity="0.35" />
      <rect x="15" y="12" width="22" height="28" rx="11" fill={skin} />
      <path d={hairs[cut % hairs.length]} fill={hair} />
      <circle cx="21.5" cy="27" r="1.6" fill="#2a2230" />
      <circle cx="30.5" cy="27" r="1.6" fill="#2a2230" />
      <path d="M22.5 33.5q3.5 3 7 0" fill="none" stroke="#2a2230" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

const PEOPLE: NearbyPerson[] = [
  { id: "oona", name: "Oona", angle: -55, distance: 0.72, avatar: <Face bg="#c7d9f5" skin="#f2cfb3" hair="#5b3a29" cut={0} /> },
  { id: "dev", name: "Dev", angle: 62, distance: 0.62, avatar: <Face bg="#f6d6c8" skin="#a86e4f" hair="#1f1a1c" cut={3} /> },
  { id: "marisol", name: "Marisol", angle: 150, distance: 0.76, avatar: <Face bg="#d9e9cf" skin="#e0a982" hair="#3a2420" cut={2} /> },
  { id: "teo", name: "Teo", angle: -140, distance: 0.6, avatar: <Face bg="#e7dcf6" skin="#f5d9c4" hair="#b5703c" cut={1} /> },
];

type Outcome = "works" | "fails";

export default function NearbyRadarExample() {
  const [count, setCount] = useState(4);
  const [outcome, setOutcome] = useState<Outcome>("works");
  const [what, setWhat] = useState("3 photos");
  return (
    <>
      <div className="flex justify-center px-4 py-8">
        <NearbyRadar
          people={PEOPLE.slice(0, count)}
          what={what}
          send={(_, signal) =>
            new Promise<void>((resolve, reject) => {
              const t = setTimeout(() => (outcome === "works" ? resolve() : reject(new Error("Out of range"))), outcome === "works" ? 1900 : 1300);
              signal.addEventListener("abort", () => clearTimeout(t));
            })
          }
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="People">
            <SegmentedControl aria-label="People" size="sm" value={String(count)} onValueChange={(v) => setCount(Number(v))} options={["0", "1", "2", "4"].map((v) => ({ value: v, label: v === "0" ? "None yet" : v }))} />
          </PanelRow>
          <PanelRow label="Sending">
            <SegmentedControl aria-label="Sending" size="sm" value={what} onValueChange={setWhat} options={["3 photos", "a voice memo", "the itinerary"].map((v) => ({ value: v, label: v[0]!.toUpperCase() + v.slice(1) }))} />
          </PanelRow>
          <PanelRow label="Transfer">
            <SegmentedControl aria-label="Transfer" size="sm" value={outcome} onValueChange={(v) => setOutcome(v as Outcome)} options={[{ value: "works", label: "Goes through" }, { value: "fails", label: "Drops out" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
