"use client";

import { useState } from "react";
import { KeycapKeyboard } from "@/components/ui/some-uiux/keycap-keyboard/keycap-keyboard";

export const title = "Door code pad";
export const flush = true;

const PAD = [
  ["7", "8", "9"],
  ["4", "5", "6"],
  ["1", "2", "3"],
  ["backspace:1", "0", "enter:1"],
];

/** Your own rows and your own read-out: a four-digit code for a shared workshop door. */
export default function DoorCodePadExample() {
  const [code, setCode] = useState("");
  const digits = code.replace(/\D/g, "").slice(-4);
  const sent = code.endsWith("\n");
  return (
    <div className="grid justify-items-center gap-5 px-4 py-10 sm:py-14">
      <div className="grid justify-items-center gap-1.5">
        <p className="text-[12.5px] text-muted-foreground">Workshop door, bay 3</p>
        <div className="flex gap-2" aria-hidden>
          {Array.from({ length: 4 }, (_, i) => (
            <span key={i} className="grid size-9 place-items-center rounded-[8px] border border-border bg-card font-mono text-lg tabular-nums">
              {digits[i] ? "•" : ""}
            </span>
          ))}
        </div>
        <p role="status" className="min-h-5 text-[12.5px] text-muted-foreground">
          {sent ? (digits.length === 4 ? "Code sent, the door unlocks for 20 seconds" : "The code has four digits") : `${digits.length} of 4 digits`}
        </p>
      </div>
      <KeycapKeyboard
        keys={PAD}
        showText={false}
        maxLength={5}
        value={sent ? "" : code}
        onValueChange={(v) => setCode(v)}
        label="Door code keypad"
        className="max-w-[240px]"
      />
    </div>
  );
}
