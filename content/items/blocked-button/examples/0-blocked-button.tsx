"use client";

import { useState } from "react";
import { BlockedButton } from "@/components/ui/some-uiux/blocked-button/blocked-button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";

export const title = "Blocked Button";
export const flush = true;

export default function BlockedButtonExample() {
  const [child, setChild] = useState("");
  const [age, setAge] = useState("");
  const [phone, setPhone] = useState("");
  const [floats, setFloats] = useState(false);
  const [booked, setBooked] = useState("");
  const years = Number(age);
  return (
    <div className="mx-auto w-full max-w-md px-3 py-6 sm:py-10">
      <form noValidate onSubmit={(e) => e.preventDefault()} onInput={() => setBooked("")} className="rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
        <h3 className="text-[16px] font-semibold tracking-[-0.01em]">Swimming on Saturdays</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">Ten lessons from 9 January, 10:00 in the small pool. For children of 5 to 8.</p>
        <div className="mt-4 grid gap-1">
          <FormField label="Child’s first name" id="swim-name">
            <Input value={child} onChange={(e) => setChild(e.target.value)} autoComplete="off" />
          </FormField>
          <div className="mt-3 grid grid-cols-[5rem_minmax(0,1fr)] gap-3">
            <FormField label="Age" id="swim-age">
              <Input inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, "").slice(0, 2))} />
            </FormField>
            <FormField label="Phone, in case we need you" id="swim-phone">
              <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
            </FormField>
          </div>
          <Checkbox className="mt-4" id="swim-floats" label="Can float on their back without help" checked={floats} onChange={(e) => setFloats(e.target.checked)} />
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <p role="status" className="min-w-0 flex-1 basis-32 text-[13px] text-muted-foreground">
            {booked || "£84 for ten lessons"}
          </p>
          <BlockedButton
            type="submit"
            size="lg"
            blockers={[
              !child.trim() && { reason: "Add your child’s name", target: "swim-name" },
              !age && { reason: "Add their age", target: "swim-age" },
              age !== "" && (years < 5 || years > 8) && { reason: "This group is for 5 to 8", target: "swim-age" },
              phone.replace(/\D/g, "").length < 7 && { reason: "Add a phone number", target: "swim-phone" },
              !floats && { reason: "Tick this once they can float. Until then, choose the Friday group", target: "swim-floats" },
            ]}
            onClick={() => setBooked(`A place is kept for ${child.trim()}.`)}
          >
            Keep a place
          </BlockedButton>
        </div>
      </form>
    </div>
  );
}
