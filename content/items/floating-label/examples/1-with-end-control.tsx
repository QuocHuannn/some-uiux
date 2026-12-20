"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { FloatingLabelInput } from "@/components/ui/some-uiux/floating-label/floating-label";

export const title = "Prefilled, with a control at the end";

function Eye({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8Z" />
      <circle cx="8" cy="8" r="2" />
      {!open && <path d="M2.5 2.5l11 11" />}
    </svg>
  );
}

export default function FloatingLabelEndExample() {
  const [shown, setShown] = useState(false);
  return (
    <div className="mx-auto grid w-full max-w-[360px] gap-1">
      {/* A value on first paint draws the label raised from the start: no float-in on load. */}
      <FloatingLabelInput label="Workshop handle" defaultValue="maple-and-loom" autoComplete="username" hint="Shown on your stall page." />
      <FloatingLabelInput
        label="Passphrase"
        type={shown ? "text" : "password"}
        autoComplete="current-password"
        defaultValue="four quiet harbour lamps"
        end={<Button type="button" variant="ghost" size="sm" aria-label={shown ? "Hide passphrase" : "Show passphrase"} aria-pressed={shown} icon={<Eye open={shown} />} onClick={() => setShown((s) => !s)} />}
      />
      <FloatingLabelInput placement="above" label="Stall number" inputMode="numeric" defaultValue="B-14" error="Stall B-14 is taken for that weekend." />
    </div>
  );
}
