/* Small drawn visuals for the timeline cards; all made-up data. */

import type { ReactNode } from "react";
import { Bike, MapPin, MessageCircle, Star, Users } from "lucide-react";
import type { TimelineEvent } from "@/components/ui/some-uiux/event-timeline/event-timeline";

function Line({ points }: { points: number[] }) {
  const max = Math.max(...points);
  const d = points.map((p, i) => `${i ? "L" : "M"}${((i / (points.length - 1)) * 100).toFixed(1)} ${(56 - (p / max) * 44).toFixed(1)}`).join(" ");
  return (
    <svg viewBox="0 0 100 64" preserveAspectRatio="none" aria-hidden="true" className="size-full text-foreground">
      <path d={`${d} L100 64 L0 64 Z`} className="fill-foreground/[0.06]" />
      <path d={d} fill="none" stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div className="grid size-full place-content-center gap-1 bg-muted/40 text-center">
      <span className="text-3xl font-semibold tracking-tight tabular-nums">{value}</span>
      <span className="text-[11px] text-muted-foreground">{label}</span>
    </div>
  );
}

function Route() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden="true" className="size-full bg-muted/40">
      <path d="M14 80 C 40 20, 70 90, 96 46 S 140 30, 148 18" fill="none" className="stroke-foreground/50" strokeWidth={2} strokeDasharray="4 4" />
      {[
        [14, 80],
        [96, 46],
        [148, 18],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={4.5} className="fill-background stroke-foreground" strokeWidth={2} />
      ))}
    </svg>
  );
}

function Bars({ values }: { values: number[] }) {
  const max = Math.max(...values);
  return (
    <div className="flex size-full items-end gap-1.5 bg-muted/40 px-4 pt-4 pb-3">
      {values.map((v, i) => (
        <span key={i} className="flex-1 rounded-t-sm bg-foreground/70" style={{ height: `${(v / max) * 100}%` }} />
      ))}
    </div>
  );
}

function Quote({ children }: { children: ReactNode }) {
  return <div className="grid size-full place-items-center bg-muted/40 px-5 text-center text-[13px] italic leading-snug text-muted-foreground">{children}</div>;
}

const meta = (icon: ReactNode, text: string) => (
  <>
    {icon}
    <span>{text}</span>
  </>
);

// A neighbourhood bike courier's first two years.
export const COURIER_EVENTS: TimelineEvent[] = [
  { id: "first-run", date: "2025-02-03", title: "First delivery", media: <Route />, meta: meta(<Bike aria-hidden="true" />, "2.4 km, one parcel") },
  { id: "riders", date: "2025-04-19", title: "Three riders on the rota", media: <Figure value="3" label="riders" />, meta: meta(<Users aria-hidden="true" />, "Two part-time") },
  { id: "bakery", date: "2025-07-08", title: "Morning bread round", media: <Bars values={[4, 6, 5, 9, 12, 14, 13]} />, meta: meta(<MapPin aria-hidden="true" />, "11 cafés on the loop") },
  { id: "rain", date: "2025-10-22", title: "Rain covers for every bag", media: <Quote>“Dry letters in a storm. Finally.”</Quote>, meta: meta(<MessageCircle aria-hidden="true" />, "42 notes from customers") },
  { id: "hub", date: "2026-01-12", title: "A hub by the canal", media: <Figure value="180 m²" label="workshop and racks" />, meta: meta(<MapPin aria-hidden="true" />, "Lock 7, east bank") },
  { id: "weekly", date: "2026-03-30", title: "Weekly deliveries pass 1,000", media: <Line points={[120, 180, 260, 340, 420, 610, 780, 1040]} />, meta: meta(<Bike aria-hidden="true" />, "1,042 in the week") },
  { id: "rating", date: "2026-06-14", title: "4.9 from the neighbourhood", media: <Figure value="4.9" label="from 860 reviews" />, meta: meta(<Star aria-hidden="true" />, "Top courier in the district") },
  { id: "cargo", date: "2026-09-02", title: "Two cargo bikes", media: <Bars values={[3, 5, 8, 7, 10, 16, 18]} />, meta: meta(<Bike aria-hidden="true" />, "Up to 120 kg a run") },
];
