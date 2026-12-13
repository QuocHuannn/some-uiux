"use client";

import { useState } from "react";
import { Field } from "@/components/ui/some-uiux/input";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";

export const title = "Number Field";

const usd = { style: "currency", currency: "USD" } as const;

export default function NumberFieldExample() {
  const [seats, setSeats] = useState<number | null>(3);
  return (
    <div className="mx-auto grid w-full max-w-xl gap-x-8 gap-y-6 p-5 sm:grid-cols-2">
      <Field label="Seats" id="nf-seats" hint={seats === null ? "No seats set." : `${seats} of 25 seats used.`}>
        <NumberField id="nf-seats" value={seats} onValueChange={setSeats} min={1} max={25} />
      </Field>
      <Field label="Budget per run" id="nf-budget" hint="Steps of $0.50. Hold an arrow to run.">
        <NumberField id="nf-budget" defaultValue={2.5} min={0} max={50} step={0.5} formatOptions={usd} stepper="stacked" />
      </Field>
      <Field label="Max output tokens" id="nf-tokens" hint="PageUp and PageDown move by 1,000.">
        <NumberField id="nf-tokens" defaultValue={4096} min={256} max={128000} step={256} largeStep={1000} stepper="stacked" suffix="tokens" />
      </Field>
      <Field label="Temperature" id="nf-temp" hint="Scroll the wheel while focused.">
        <NumberField id="nf-temp" defaultValue={0.7} min={0} max={2} step={0.1} wheel formatOptions={{ minimumFractionDigits: 1, maximumFractionDigits: 2 }} />
      </Field>
      <Field label="Retries (read only)" id="nf-ro">
        <NumberField id="nf-ro" defaultValue={3} readOnly />
      </Field>
      <Field label="Timeout (disabled)" id="nf-off">
        <NumberField id="nf-off" defaultValue={30} disabled suffix="s" />
      </Field>
    </div>
  );
}
