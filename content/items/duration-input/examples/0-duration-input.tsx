"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { DurationInput, toIsoDuration } from "@/components/ui/some-uiux/duration-input/duration-input";

export const title = "Duration Input";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export default function DurationInputExample() {
  const [timeout, setTimeoutMs] = useState<number | null>(90 * MIN);
  const [keep, setKeep] = useState<number | null>(14 * DAY);
  return (
    <div className="mx-auto grid w-full max-w-md gap-4 p-4 sm:p-5">
      <FormField label="Job timeout" hint="Between 1 minute and 6 hours.">
        <DurationInput value={timeout} onValueChange={setTimeoutMs} units={["h", "m", "s"]} min={MIN} max={6 * HOUR} presets={[5 * MIN, 15 * MIN, 30 * MIN, HOUR]} />
      </FormField>
      <FormField label="Keep logs for" hint="Up to 90 days.">
        <DurationInput value={keep} onValueChange={setKeep} units={["d", "h"]} max={90 * DAY} showIso />
      </FormField>
      <FormField label="Debounce" optional>
        <DurationInput units={["s", "ms"]} defaultValue={350} max={10_000} size="sm" />
      </FormField>
      <p className="text-[12px] text-muted-foreground">
        Values: <code className="font-mono text-foreground">{timeout ?? "null"}</code> ms (<code className="font-mono text-foreground">{timeout === null ? "–" : toIsoDuration(timeout)}</code>), <code className="font-mono text-foreground">{keep ?? "null"}</code> ms
      </p>
    </div>
  );
}
