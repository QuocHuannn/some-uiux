"use client";

import { useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { GiftUnwrap } from "@/components/ui/some-uiux/gift-unwrap/gift-unwrap";
import { Progress } from "@/components/ui/some-uiux/progress";
import { Switch } from "@/components/ui/some-uiux/switch";

/** What the code of the Installation page's third step draws, word for word. */
export const FirstItemDemo = () => (
  <GiftUnwrap label="A present for you" tag="For you" paper="#3b3a94" ribbon="#dbcbb0">
    <p className="rounded-xl border bg-card p-8 text-lg">Your first item. The code is yours.</p>
  </GiftUnwrap>
);

/** Accents to try: each with the text colour that reads on it, for light and for dark. */
const ACCENTS = [
  { name: "Violet", light: ["oklch(0.54 0.23 292)", "oklch(0.985 0 0)"], dark: ["oklch(0.72 0.17 292)", "oklch(0.145 0 0)"] },
  { name: "Green", light: ["oklch(0.5 0.13 155)", "oklch(0.985 0 0)"], dark: ["oklch(0.78 0.16 155)", "oklch(0.145 0 0)"] },
  { name: "Orange", light: ["oklch(0.55 0.17 42)", "oklch(0.985 0 0)"], dark: ["oklch(0.77 0.15 55)", "oklch(0.145 0 0)"] },
  { name: "None", light: ["", ""], dark: ["", ""] },
] as const;

/** One region, three parts, one variable: pick an accent and everything inside follows. */
export function RecolourDemo() {
  const [at, setAt] = useState(0);
  const a = ACCENTS[at];
  const on = a.name !== "None";
  return (
    <div className="flex flex-wrap items-center gap-x-10 gap-y-6">
      <div
        className={`grid w-full max-w-[300px] gap-5 rounded-xl border bg-card p-6 text-card-foreground ${on ? "[--su-accent-foreground:var(--on-l)] [--su-accent:var(--ac-l)] dark:[--su-accent-foreground:var(--on-d)] dark:[--su-accent:var(--ac-d)]" : ""}`}
        style={(on ? { "--ac-l": a.light[0], "--on-l": a.light[1], "--ac-d": a.dark[0], "--on-d": a.dark[1] } : {}) as CSSProperties}
      >
        <Progress label="Build" value={64} />
        <Switch defaultChecked label="Notify me" />
        <Button className="w-full">Deploy</Button>
      </div>
      <fieldset>
        <legend className="mb-2 text-[14px] font-medium">--su-accent</legend>
        <div className="grid gap-1">
          {ACCENTS.map((x, i) => (
            <label key={x.name} className="flex min-h-10 cursor-pointer items-center gap-2.5 text-[15px]">
              <input type="radio" name="accent" checked={at === i} onChange={() => setAt(i)} className="size-4 accent-foreground" />
              {x.name === "None" ? "Not set: your --primary" : x.name}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
