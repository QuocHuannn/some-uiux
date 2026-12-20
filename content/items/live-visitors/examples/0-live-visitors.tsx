"use client";

import { useEffect, useRef, useState } from "react";
import { LiveVisitors, type LiveConnection, type LiveEvent, type LivePage, type LivePing } from "@/components/ui/some-uiux/live-visitors/live-visitors";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Live Visitors";
export const flush = true;

/** Made-up places and pages for the sample stream; a real card is fed by your analytics socket or a short poll. */
const CITIES = [
  { city: "Lisbon", country: "Portugal", code: "PT", lat: 38.7, lon: -9.1 },
  { city: "Nairobi", country: "Kenya", code: "KE", lat: -1.3, lon: 36.8 },
  { city: "Seoul", country: "South Korea", code: "KR", lat: 37.6, lon: 127 },
  { city: "Montréal", country: "Canada", code: "CA", lat: 45.5, lon: -73.6 },
  { city: "Melbourne", country: "Australia", code: "AU", lat: -37.8, lon: 145 },
  { city: "Mexico City", country: "Mexico", code: "MX", lat: 19.4, lon: -99.1 },
  { city: "Warsaw", country: "Poland", code: "PL", lat: 52.2, lon: 21 },
  { city: "Hanoi", country: "Vietnam", code: "VN", lat: 21, lon: 105.8 },
  { city: "Cape Town", country: "South Africa", code: "ZA", lat: -33.9, lon: 18.4 },
  { city: "Oslo", country: "Norway", code: "NO", lat: 59.9, lon: 10.8 },
];
const ACTIONS = ["Created a workspace", "Moved to the Studio plan", "Joined from an invite"];
const START_PAGES: LivePage[] = [
  { path: "/blog/offline-sync", visitors: 23 },
  { path: "/templates", visitors: 17 },
  { path: "/signup", visitors: 9 },
  { path: "/careers", visitors: 6 },
  { path: "/docs/install", visitors: 3 },
];
const TICK = 1200;

/** A small seeded generator, so the sample stream is the same on every visit. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

interface Stream {
  tick: number;
  count: number;
  pages: LivePage[];
  pings: (LivePing & { at: number })[];
  events: (Omit<LiveEvent, "time" | "timeLabel"> & { at: number })[];
}

const START_EVENTS: Stream["events"] = [
  { id: "e-a", label: "Moved to the Studio plan", place: "Oslo, Norway", country: "NO", at: -4 },
  { id: "e-b", label: "Created a workspace", place: "Hanoi, Vietnam", country: "VN", at: -11 },
  { id: "e-c", label: "Joined from an invite", place: "Cape Town, South Africa", country: "ZA", at: -19 },
];
const START_PINGS: Stream["pings"] = [
  { id: "p-a", lat: 59.9, lon: 10.8, at: -2 },
  { id: "p-b", lat: 38.7, lon: -9.1, at: -1 },
  { id: "p-c", lat: -37.8, lon: 145, at: 0 },
];

const ago = (s: number) => (s < 3 ? { time: "now", timeLabel: "just now" } : { time: `${s}s`, timeLabel: `${s} seconds ago` });

export default function LiveVisitorsExample() {
  const [paused, setPaused] = useState(false);
  const [connection, setConnection] = useState<LiveConnection>("live");
  const [stream, setStream] = useState<Stream>({ tick: 0, count: 74, pages: START_PAGES, pings: START_PINGS, events: START_EVENTS });
  const [visible, setVisible] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const rand = useRef(rng(7));

  // The sample stream runs only while it is on screen, the tab is visible, the card is live and not paused.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (paused || !visible || connection !== "live") return;
    const id = setInterval(() => {
      if (document.visibilityState === "hidden") return;
      const r = rand.current;
      setStream((s) => {
        const tick = s.tick + 1;
        const c = CITIES[Math.floor(r() * CITIES.length)]!;
        const convert = tick % 3 === 0;
        const count = Math.max(40, Math.min(120, s.count + Math.round((r() - 0.45) * 4)));
        const pages = s.pages.map((p) => ({ ...p, visitors: Math.max(1, p.visitors + Math.round((r() - 0.5) * 3)) }));
        const ping = { id: `p${tick}`, lat: c.lat + (r() - 0.5) * 2, lon: c.lon + (r() - 0.5) * 2, strong: convert, label: convert ? c.city : undefined, at: tick };
        const events = convert ? [{ id: `e${tick}`, label: ACTIONS[Math.floor(r() * ACTIONS.length)]!, place: `${c.city}, ${c.country}`, country: c.code, at: tick }, ...s.events].slice(0, 6) : s.events;
        return { tick, count, pages, pings: [...s.pings.filter((p) => tick - p.at < 6), ping], events };
      });
    }, TICK);
    return () => clearInterval(id);
  }, [paused, visible, connection]);

  const seconds = (at: number) => Math.round(((stream.tick - at) * TICK) / 1000);
  return (
    <div ref={wrap} className="flex justify-center px-4 py-10">
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Socket">
            <SegmentedControl
              aria-label="Connection"
              size="sm"
              value={connection}
              onValueChange={(v) => setConnection(v as LiveConnection)}
              options={[
                { value: "live", label: "Live" },
                { value: "reconnecting", label: "Dropped" },
                { value: "connecting", label: "Connecting" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
      <LiveVisitors
        count={stream.count}
        pages={stream.pages}
        pings={stream.pings}
        events={stream.events.map((e) => ({ ...e, ...ago(seconds(e.at)) }))}
        connection={connection}
        paused={paused}
        onPausedChange={setPaused}
        tag="Demo stream"
      />
    </div>
  );
}
