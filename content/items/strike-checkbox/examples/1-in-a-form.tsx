"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { StrikeCheckbox } from "@/components/ui/some-uiux/strike-checkbox/strike-checkbox";

export const title = "In a form";
export const flush = true;

const CHECKS = [
  { value: "backup", label: "Last night's backup opens" },
  { value: "flag", label: <>The <code className="rounded bg-foreground/7 px-1 py-px font-mono text-[.88em]">new-checkout</code> flag is off for everyone</> },
  { value: "note", label: <>The <a href="#release-note" className="underline underline-offset-3">release note</a> says what changes for customers</> },
];

/** Native boxes: the form sends them, asks for the ones it needs and puts them back on reset. */
export default function InAForm() {
  const [checks, setChecks] = useState<string[]>(["backup"]);
  const [missing, setMissing] = useState(false);
  const [sent, setSent] = useState("");
  const every = checks.length === CHECKS.length;
  return (
    <form
      noValidate
      className="mx-auto w-full max-w-[440px] px-4 py-6"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setMissing(!data.has("seen"));
        setSent(data.has("seen") ? `Sent: ${[...data.entries()].map(([k, v]) => `${k}=${v}`).join(", ")}` : "");
      }}
      onReset={() => {
        setChecks(["backup"]);
        setMissing(false);
        setSent("");
      }}
    >
      <fieldset className="grid gap-3 rounded-2xl border bg-card p-5">
        <legend className="sr-only">Before the release</legend>
        <StrikeCheckbox label="Before the release" checked={every} indeterminate={checks.length > 0 && !every} aria-controls="release-checks" onCheckedChange={() => setChecks(every ? [] : CHECKS.map((c) => c.value))} />
        <div id="release-checks" className="grid gap-3 border-t ps-[30px] pt-3">
          {CHECKS.map((c) => (
            <StrikeCheckbox key={c.value} name="check" value={c.value} label={c.label} checked={checks.includes(c.value)} onCheckedChange={(on) => setChecks((v) => (on ? [...v, c.value] : v.filter((x) => x !== c.value)))} />
          ))}
        </div>
        <div className="border-t pt-3">
          <StrikeCheckbox name="seen" required aria-invalid={missing || undefined} aria-describedby={missing ? "seen-error" : undefined} label="Someone else has looked at it" onCheckedChange={(on) => on && setMissing(false)} />
          {missing && (
            <p id="seen-error" role="alert" className="mt-1 ps-[30px] text-[12.5px] text-red-700 dark:text-red-300">
              Ask one more person before you send it.
            </p>
          )}
        </div>
      </fieldset>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button type="submit">Send</Button>
        <Button type="reset" variant="secondary">
          Reset
        </Button>
        <p role="status" className="min-w-0 basis-full text-[12.5px] break-words text-muted-foreground sm:basis-auto">
          {sent}
        </p>
      </div>
    </form>
  );
}
