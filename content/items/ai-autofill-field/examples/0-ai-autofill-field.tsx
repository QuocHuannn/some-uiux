"use client";

import { useRef, useState } from "react";
import { AiAutofillGroup, type AutofillFieldInput, type AutofillFieldState } from "@/components/ui/some-uiux/ai-autofill-field/ai-autofill-field";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "AI Autofill Field";
export const flush = true;

const FIELDS: AutofillFieldInput[] = [
  { id: "merchant", label: "Merchant", suggestedValue: "Harbor Lane Bakery", source: "Receipt header", confidence: 0.97, placeholder: "Who you paid" },
  { id: "total", label: "Total", suggestedValue: "€38.60", source: "Total line", confidence: 0.95, placeholder: "€0.00" },
  { id: "date", label: "Date", suggestedValue: "18 Dec 2026", source: "Printed date", confidence: 0.9, placeholder: "When you paid" },
  { id: "category", label: "Category", suggestedValue: "Team meals", source: "Your last five claims", confidence: 0.81, placeholder: "Pick a category" },
];

// A stand-in for the model call: each field takes a little longer than the one before.
const LATENCY: Record<string, number> = { merchant: 380, total: 520, date: 640, category: 900 };

export default function AiAutofillFieldExample() {
  const [failing, setFailing] = useState("none");
  const tries = useRef<Record<string, number>>({});

  const extract = (field: AutofillFieldState) => {
    const { promise, resolve, reject } = Promise.withResolvers<string>();
    const attempt = (tries.current[field.id] ?? 0) + 1;
    tries.current[field.id] = attempt;
    window.setTimeout(() => {
      // The failing field fails on its first read only, so Retry recovers.
      if (field.id === failing && attempt === 1) reject(new Error("The receipt is creased here. Type it in or retry."));
      else resolve(field.suggestedValue);
    }, LATENCY[field.id] ?? 500);
    return promise;
  };

  return (
    <div className="mx-auto w-full max-w-[600px] px-4 py-10">
      <AiAutofillGroup key={failing} title="Expense claim" subtitle="receipt-0412.jpg · 4 fields" defaultFields={FIELDS} extract={extract} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="A read fails">
            <SegmentedControl
              size="sm"
              aria-label="A read fails"
              value={failing}
              onValueChange={(v) => {
                setFailing(v);
                tries.current = {};
              }}
              options={[
                { value: "none", label: "None" },
                { value: "total", label: "Total" },
                { value: "category", label: "Category" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
