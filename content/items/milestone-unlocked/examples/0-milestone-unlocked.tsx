"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { MilestoneMedal, MilestoneUnlocked, type MedalTier } from "@/components/ui/some-uiux/milestone-unlocked/milestone-unlocked";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Milestone Unlocked";
export const flush = true;

const Sprout = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 21v-9" />
    <path d="M12 12c0-4 3-6.5 7-6.5 0 4-3 6.5-7 6.5Z" />
    <path d="M12 14.5c0-3-2.2-5-5.5-5 0 3 2.2 5 5.5 5Z" />
  </svg>
);
const Book = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 1 4 17.5Z" />
    <path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 0 1.5-1.5Z" />
  </svg>
);
const Mountain = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="m3 19 6.5-11 4 6.5 2.5-4L21 19Z" />
  </svg>
);
const Share = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 10V2.5M5 5.25 8 2.25l3 3M3.5 8.5v4a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-4" />
  </svg>
);

const TIERS = [
  { value: "bronze", label: "Bronze" },
  { value: "silver", label: "Silver" },
  { value: "gold", label: "Gold" },
  { value: "accent", label: "Accent" },
];
const ON_OFF = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
];

export default function MilestoneUnlockedExample() {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [tier, setTier] = useState("gold");
  const [confetti, setConfetti] = useState("on");
  const [share, setShare] = useState("on");
  const [shared, setShared] = useState(false);

  return (
    <div className="mx-auto grid w-full max-w-[440px] gap-3 px-4 py-8">
      <div className="rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <p className="text-[13px] font-medium">Today’s lesson</p>
        <p className="mt-0.5 text-[12.5px] text-muted-foreground">Ordering at a market · 12 minutes</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            onClick={() => {
              setDone(true);
              setShared(false);
              setOpen(true);
            }}
          >
            {done ? "Finish again" : "Finish lesson"}
          </Button>
          <p className="text-[12px] text-muted-foreground" role="status">
            {shared ? "Link copied to share." : done ? "Lesson done. 7 days in a row." : "Day 7 of your streak is one lesson away."}
          </p>
        </div>
        <div className="mt-4 border-t border-border pt-3">
          <p className="mb-2 text-[12px] text-muted-foreground">Your shelf</p>
          <ul className="flex flex-wrap items-center gap-4">
            <li>
              <MilestoneMedal icon={<Sprout />} tier={done ? (tier as MedalTier) : "gold"} locked={!done} progress={6 / 7} size={52} label="Seven-day run" />
            </li>
            <li>
              <MilestoneMedal icon={<Book />} tier="silver" size={52} label="First 50 words" />
            </li>
            <li>
              <MilestoneMedal icon={<Mountain />} locked progress={0.42} size={52} label="Thirty-day run" />
            </li>
          </ul>
        </div>
      </div>
      <MilestoneUnlocked
        open={open}
        onOpenChange={setOpen}
        confetti={confetti === "on"}
        milestone={{ name: "Seven-day run", description: "A lesson every day for a week. Small and steady adds up.", icon: <Sprout />, tier: tier as MedalTier, earnedAt: "2026-12-20" }}
        next="Next up: the thirty-day run, at your own pace."
        action={
          share === "on"
            ? {
                label: "Share",
                icon: <Share />,
                onClick: () => {
                  setShared(true);
                  setOpen(false);
                },
              }
            : undefined
        }
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Tier">
            <SegmentedControl aria-label="Tier" size="sm" options={TIERS} value={tier} onValueChange={setTier} />
          </PanelRow>
          <PanelRow label="Confetti">
            <SegmentedControl aria-label="Confetti" size="sm" options={ON_OFF} value={confetti} onValueChange={setConfetti} />
          </PanelRow>
          <PanelRow label="Share action">
            <SegmentedControl aria-label="Share action" size="sm" options={ON_OFF} value={share} onValueChange={setShare} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
