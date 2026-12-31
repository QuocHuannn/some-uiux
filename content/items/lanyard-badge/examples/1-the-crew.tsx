"use client";
/* eslint-disable @next/next/no-img-element */

import { BadgePassBack, BadgePassFront } from "@/components/ui/some-uiux/lanyard-badge/badge-pass";
import { LanyardBadge } from "@/components/ui/some-uiux/lanyard-badge/lanyard-badge";

export const title = "The crew";
export const flush = true;

const CREW = [
  { name: "Leo Duarte", role: "Stage and light", photo: "leo-duarte", color: "color-mix(in oklab, var(--chart-5) 84%, black)", length: 104, rows: [{ label: "Ask about", value: "Cables, rigging" }, { label: "Radio", value: "Channel 3" }, { label: "Speaks", value: "Portuguese, English" }] },
  { name: "Priya Raman", role: "Speakers and schedule", photo: "priya-raman", color: "color-mix(in oklab, var(--chart-1) 84%, black)", length: 138, rows: [{ label: "Ask about", value: "Slides, timing" }, { label: "Radio", value: "Channel 1" }, { label: "Speaks", value: "Tamil, English" }] },
  { name: "Jonas Berg", role: "Doors and access", photo: "jonas-berg", color: "color-mix(in oklab, var(--chart-3) 84%, black)", length: 116, rows: [{ label: "Ask about", value: "Lifts, lost badges" }, { label: "Radio", value: "Channel 2" }, { label: "Speaks", value: "Danish, German" }] },
];

export default function TheCrew() {
  return (
    <div className="mx-auto w-full max-w-4xl pb-6">
      <ul className="grid gap-y-2 md:grid-cols-3">
        {CREW.map((p) => (
          <li key={p.name}>
            <LanyardBadge
              label={`Crew badge of ${p.name}`}
              width={212}
              length={p.length}
              strapColor={p.color}
              strapText="CREW"
              turnLabels={{ back: `What to ask ${p.name} about`, front: `Back to ${p.name}` }}
              front={<BadgePassFront className="min-h-[296px]" color={p.color} event="Crew" detail="Here to help" name={p.name} role={p.role} avatar={<img src={`/demo/avatars/${p.photo}.svg`} alt="" />} />}
              back={<BadgePassBack color={p.color} title={p.name} rows={p.rows} note="Say hello, they like it." />}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
