"use client";
/* eslint-disable @next/next/no-img-element */

import { CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { BadgePassBack, BadgePassFront } from "@/components/ui/some-uiux/lanyard-badge/badge-pass";
import { LanyardBadge } from "@/components/ui/some-uiux/lanyard-badge/lanyard-badge";
import { QRCode } from "@/components/ui/some-uiux/qr-code/qr-code";

export const title = "Lanyard Badge";
export const flush = true;

const DAY = [
  { at: "09:30", what: "Doors and coffee" },
  { at: "11:00", what: "Your talk, Hall 2" },
  { at: "18:00", what: "Dinner at the pier" },
];

export default function LanyardBadgeExample() {
  return (
    <div className="mx-auto grid w-full max-w-3xl items-center gap-x-4 px-4 pb-6 md:grid-cols-[1fr_1.15fr]">
      <div className="order-2 md:order-1 md:pt-6">
        <h3 className="text-[26px] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">Your badge is ready, Maya</h3>
        <p className="mt-2 text-[14px] leading-relaxed text-pretty text-muted-foreground">Show it at the door, on your phone or printed. The back has your check-in code.</p>
        <ul className="mt-5 border-t">
          {DAY.map((d) => (
            <li key={d.at} className="flex gap-4 border-b py-2.5 text-[13.5px]">
              <span className="w-12 flex-none text-muted-foreground tabular-nums">{d.at}</span>
              <span>{d.what}</span>
            </li>
          ))}
        </ul>
        <Button className="mt-5" variant="secondary" icon={<CalendarPlus />}>
          Add to calendar
        </Button>
      </div>
      <LanyardBadge
        className="order-1 md:order-2"
        label="Speaker badge of Maya Okafor"
        strapText="FIELDNOTES"
        front={<BadgePassFront event="Fieldnotes" detail="14 to 16 May, Lisbon" name="Maya Okafor" role="Research lead, Harbour Studio" avatar={<img src="/demo/avatars/maya-okafor.svg" alt="" />} pass="Speaker" number="0142" />}
        back={
          <BadgePassBack title="Check in at the door" note="Lost and found: desk by the stairs, hall 1.">
            <div className="mx-auto">
              <QRCode value="fieldnotes:0142:maya-okafor" size={132} label="Check-in code of Maya Okafor" />
            </div>
          </BadgePassBack>
        }
      />
    </div>
  );
}
