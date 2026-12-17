"use client";

import { OrbitLogos, type OrbitApp } from "@/components/ui/some-uiux/orbit-logos/orbit-logos";
import { MARKS } from "./marks";

export const title = "Orbit Logos";

const APPS: OrbitApp[] = [
  { name: "Feedline", mark: MARKS.feed, tint: "var(--chart-4)", group: "Publish", summary: "Pushes each new episode to your public feed within a minute of publishing.", connected: true, docsHref: "https://example.com/docs/feedline" },
  { name: "Clipshop", mark: MARKS.bowtie, tint: "var(--chart-5)", group: "Publish", summary: "Cuts 30-second clips for social posts from your chapter markers." },
  { name: "Scribe Lane", mark: MARKS.lines, group: "Publish", summary: "Writes searchable transcripts and suggests chapter titles." },
  { name: "Postbell", mark: MARKS.bell, tint: "var(--chart-1)", group: "Publish", summary: "Emails your subscribers the moment a show goes live." },
  { name: "Kestrel", mark: MARKS.wing, tint: "var(--chart-3)", group: "Listen", summary: "Plays your show in a car-friendly player with big buttons.", connected: true },
  { name: "Nightjar", mark: MARKS.crescent, tint: "var(--chart-1)", group: "Listen", summary: "Queues episodes for sleep timers and offline listening." },
  { name: "Halyard", mark: MARKS.sail, group: "Listen", summary: "Lets listeners leave voice replies pinned to a timestamp.", docsHref: "https://example.com/docs/halyard" },
  { name: "Tipjar", mark: MARKS.jar, tint: "var(--chart-4)", group: "Money", summary: "Collects one-off tips from a link in your show notes.", connected: true },
  { name: "Brassbox", mark: MARKS.diamond, tint: "var(--chart-5)", group: "Money", summary: "Runs paid tiers with early episodes for members." },
  { name: "Adwhistle", mark: MARKS.horn, tint: "var(--chart-3)", group: "Money", summary: "Sells host-read ad spots and fills empty slots on its own." },
];

function Wavelet() {
  return (
    <svg viewBox="0 0 32 32" role="img" aria-label="Wavelet" className="size-[46%] text-primary">
      {[6, 12, 20, 12, 6].map((h, i) => (
        <rect key={i} x={4 + i * 5.2} y={16 - h / 2} width="3.2" height={h} rx="1.6" fill="currentColor" />
      ))}
    </svg>
  );
}

export default function OrbitLogosExample() {
  return (
    <div className="mx-auto w-full max-w-[760px] py-6">
      <OrbitLogos
        title="Wavelet connects to"
        hub={<Wavelet />}
        apps={APPS}
        onConnect={() => new Promise((resolve) => setTimeout(resolve, 900))}
        onDisconnect={() => new Promise((resolve) => setTimeout(resolve, 600))}
      />
    </div>
  );
}
