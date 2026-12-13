"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Formats and locales";

const LOCALES = [
  { value: "en-US", label: "en-US" },
  { value: "de-DE", label: "de-DE" },
  { value: "fr-FR", label: "fr-FR" },
  { value: "ja-JP", label: "ja-JP" },
];

const FIELDS: { id: string; label: string; start: number; step: number; min?: number; max?: number; format: Intl.NumberFormatOptions }[] = [
  { id: "price", label: "Price", start: 1249.5, step: 0.5, min: 0, format: { style: "currency", currency: "EUR" } },
  { id: "share", label: "Share", start: 0.125, step: 0.005, min: 0, max: 1, format: { style: "percent", maximumFractionDigits: 1 } },
  { id: "weight", label: "Weight", start: 2.4, step: 0.1, min: 0, format: { style: "unit", unit: "kilogram", maximumFractionDigits: 1 } },
  { id: "balance", label: "Balance", start: -320, step: 10, format: { style: "currency", currency: "USD", currencySign: "accounting" } },
];

export default function FormatsExample() {
  const [locale, setLocale] = useState("en-US");
  const [values, setValues] = useState<Record<string, number | null>>(() => Object.fromEntries(FIELDS.map((f) => [f.id, f.start])));
  return (
    <>
      <div className="mx-auto grid w-full max-w-xl gap-x-8 gap-y-5 p-5 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.id} className="flex flex-col gap-1.5">
            <label htmlFor={`nf-${f.id}`} className="text-[13px] font-medium">
              {f.label}
            </label>
            <NumberField
              id={`nf-${f.id}`}
              locale={locale}
              value={values[f.id]}
              onValueChange={(v) => setValues((all) => ({ ...all, [f.id]: v }))}
              step={f.step}
              min={f.min}
              max={f.max}
              formatOptions={f.format}
            />
            <p className="text-xs text-muted-foreground">
              Stored as <code className="font-mono tabular-nums">{String(values[f.id])}</code>
            </p>
          </div>
        ))}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Locale">
            <SegmentedControl aria-label="Locale" size="sm" value={locale} onValueChange={setLocale} options={LOCALES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
