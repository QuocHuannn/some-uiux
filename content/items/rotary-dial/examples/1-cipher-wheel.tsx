"use client";

import { useId, useState } from "react";
import { RotaryDial } from "@/components/ui/some-uiux/rotary-dial/rotary-dial";
import { Input } from "@/components/ui/some-uiux/input";

export const title = "Cipher wheel";

const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

/** Shifts every letter by `k`: the outer letter reads as the inner one under it. */
function shift(text: string, k: number) {
  return text.replace(/[a-z]/gi, (ch) => {
    const base = ch <= "Z" ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + k + 26) % 26) + base);
  });
}

export default function CipherWheelExample() {
  const [k, setK] = useState(3);
  const [text, setText] = useState("Meet at the lighthouse");
  const id = useId();
  return (
    <div className="grid place-items-center gap-6 px-4 py-10 sm:grid-cols-[auto_minmax(0,20rem)] sm:justify-center sm:gap-10">
      <RotaryDial
        aria-label="Cipher shift"
        items={ABC}
        outerItems={ABC}
        value={k}
        onValueChange={setK}
        size={260}
        valueText={(letter, n) => `Shift ${n}: A becomes ${letter}`}
        renderCenter={(_, n) => (
          <>
            <span className="text-[11px] text-muted-foreground">shift</span>
            <span className="font-mono text-2xl font-semibold tabular-nums">+{n}</span>
          </>
        )}
      />
      <div className="grid w-full max-w-xs gap-3">
        <div className="grid gap-1">
          <label htmlFor={id} className="text-[12.5px] text-muted-foreground">
            Message
          </label>
          <Input id={id} value={text} onChange={(e) => setText(e.target.value)} maxLength={80} />
        </div>
        <div className="grid gap-1">
          <span className="text-[12.5px] text-muted-foreground">Encoded</span>
          <p className="min-h-10 break-words rounded-lg border border-border bg-muted px-3 py-2 font-mono text-[13.5px]">
            {shift(text, k)}
          </p>
        </div>
        <p className="text-[12px] text-muted-foreground">Read each outer letter against the inner one beneath it.</p>
      </div>
    </div>
  );
}
