"use client";

import { useId, useState } from "react";
import { GhostText, type GhostTextVariant } from "@/components/ui/some-uiux/ghost-text/ghost-text";

export const title = "Ghost Text";
export const flush = true;

/** Each field completes towards a known text: while what you typed is a prefix of it, the rest is suggested. */
function Field({ label, start, target, multiline, rows, variant }: { label: string; start: string; target: string; multiline?: boolean; rows?: number; variant?: GhostTextVariant }) {
  const id = useId();
  const [value, setValue] = useState(start);
  const suggestion = value.length < target.length && target.startsWith(value) ? target.slice(value.length) : null;
  return (
    <div className="flex flex-col gap-1.5">
      <label id={id} className="text-[13px] font-medium text-foreground">
        {label}
      </label>
      <GhostText value={value} onChange={setValue} suggestion={suggestion} multiline={multiline} rows={rows} variant={variant} aria-labelledby={id} />
    </div>
  );
}

export default function GhostTextExample() {
  return (
    <div className="mx-auto flex w-full max-w-[602px] flex-col gap-5 px-4 py-10">
      <Field label="Prompt" start="Summarize the failing tests" target="Summarize the failing tests in this pull request and suggest a fix for each one." />
      <Field
        label="Reply"
        multiline
        rows={4}
        start="Thanks for the report. I reproduced the timeout"
        target={"Thanks for the report. I reproduced the timeout on the staging cluster, and it only happens when the cache is cold.\nI'll ship a fix behind a flag today and send you a build to try tomorrow morning."}
      />
      <Field
        label="Code"
        multiline
        rows={6}
        variant="mono"
        start={"export function retry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {\n  return fn()"}
        target={"export function retry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {\n  return fn().catch((err) => {\n    if (attempts <= 1) throw err;\n    return retry(fn, attempts - 1);\n  });\n}"}
      />
    </div>
  );
}
