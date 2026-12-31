"use client";

import { useState } from "react";
import { Check, DoorOpen, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { LanyardBadge, type LanyardBadgeSide } from "@/components/ui/some-uiux/lanyard-badge/lanyard-badge";

export const title = "Visitor pass";
export const flush = true;

/** Your own content on both sides, and the side kept by the page. */
export default function VisitorPass() {
  const [side, setSide] = useState<LanyardBadgeSide>("front");
  const [inside, setInside] = useState(false);
  return (
    <div className="mx-auto w-full max-w-md pb-8">
      <LanyardBadge
        label="Visitor pass of Tomas Ortega"
        side={side}
        onSideChange={setSide}
        strapColor="var(--foreground)"
        strapText="VISITOR"
        width={248}
        foil={0.35}
        front={
          <div className="flex min-h-[272px] flex-col p-5 pt-10">
            <p className="text-[12.5px] text-muted-foreground">Visitor, today only</p>
            <p className="mt-1 text-[30px] leading-none font-semibold tracking-[-0.035em]">
              Tomas
              <br />
              Ortega
            </p>
            <dl className="mt-5 grid grid-cols-2 gap-y-3 text-[13px]">
              <div>
                <dt className="text-[11.5px] text-muted-foreground">Meeting</dt>
                <dd className="font-medium">Lena Fischer</dd>
              </div>
              <div>
                <dt className="text-[11.5px] text-muted-foreground">Floor</dt>
                <dd className="font-medium">4, north side</dd>
              </div>
            </dl>
            <p className="mt-auto flex items-center gap-2 pt-5 text-[13px] font-medium">
              <span aria-hidden className={inside ? "grid size-5 place-items-center rounded-full bg-chart-3 text-background" : "grid size-5 place-items-center rounded-full border border-dashed border-foreground/40"}>{inside && <Check className="size-3" strokeWidth={3} />}</span>
              {inside ? "Checked in at 10:04" : "Not checked in yet"}
            </p>
          </div>
        }
        back={
          <div className="flex h-full flex-col gap-3 p-5 pt-10 text-[13px]">
            <p className="text-[15px] font-semibold">While you are here</p>
            <ul className="grid list-disc gap-1.5 pl-4 leading-snug text-muted-foreground marker:text-foreground/40">
              <li>Wear the badge where people can see it.</li>
              <li>In a fire, follow Lena to the car park.</li>
              <li>Hand it back at the desk when you go.</li>
            </ul>
            <a href="#map" onClick={(e) => e.preventDefault()} className="mt-auto w-fit rounded-sm font-medium underline underline-offset-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring">
              Open the floor map
            </a>
          </div>
        }
      />
      <div className="flex flex-wrap justify-center gap-2 px-4">
        <Button variant="secondary" icon={<RotateCw />} onClick={() => setSide(side === "front" ? "back" : "front")}>
          Turn over
        </Button>
        <Button icon={<DoorOpen />} onClick={() => (setInside(!inside), setSide("front"))}>
          {inside ? "Check out" : "Check in"}
        </Button>
      </div>
    </div>
  );
}
