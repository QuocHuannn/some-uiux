"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ZipperReveal } from "@/components/ui/some-uiux/zipper-reveal/zipper-reveal";

export const title = "For members";
export const flush = true;

/** The page decides: while it says no, the zip runs back up. */
export default function ForMembers() {
  const [member, setMember] = useState(false);
  const [open, setOpen] = useState(false);
  const [asked, setAsked] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[388px] px-3 py-6">
      <ZipperReveal
        label="The supper club menu"
        open={open}
        onOpenChange={(next) => {
          setAsked(next && !member);
          setOpen(next && member);
        }}
        color="color-mix(in oklab, var(--chart-3) 52%, black)"
        printColor="color-mix(in oklab, var(--chart-4) 60%, white)"
        print="Supper club"
        metal="brass"
      >
        <div className="flex min-h-[300px] flex-col items-center justify-center p-6 text-center">
          <p className="text-[13px] text-muted-foreground">Friday, 19:30, eight seats</p>
          <ul className="mt-4 grid gap-2.5 text-[17px] font-medium tracking-[-0.01em]">
            <li>Smoked beetroot, dill, rye</li>
            <li>Barley with brown butter leeks</li>
            <li>Quince, burnt cream</li>
          </ul>
          <Button className="mt-6">Take a seat</Button>
        </div>
      </ZipperReveal>
      <div className="mt-3 flex items-center justify-between gap-4 rounded-xl border p-3.5 text-[13.5px]">
        <p aria-live="polite" className="text-pretty">
          {member ? "You are in. Pull the zip." : asked ? "This one is for members. Switch it on to look." : "The menu is for members."}
        </p>
        <Switch
          label="Member"
          checked={member}
          onCheckedChange={(v) => {
            setMember(v);
            setAsked(false);
            if (!v) setOpen(false);
          }}
        />
      </div>
    </div>
  );
}
