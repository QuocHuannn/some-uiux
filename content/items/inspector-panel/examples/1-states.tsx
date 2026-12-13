"use client";

import { useState } from "react";
import { InspectorPanel, type InspectorSection, type InspectorValues } from "@/components/ui/some-uiux/inspector-panel/inspector-panel";

export const title = "Narrow, checked and empty";
export const flush = true;

const SECTIONS: InspectorSection[] = [
  {
    id: "step",
    title: "Step",
    fields: [
      { key: "name", label: "Name", type: "text", validate: (v) => (String(v ?? "").trim() ? null : "Give the step a name.") },
      { key: "id", label: "Step id", type: "readonly", copy: true, mono: true },
      {
        key: "endpoint",
        label: "Endpoint",
        type: "text",
        mono: true,
        validate: (v) => (/^https:\/\//.test(String(v ?? "")) ? null : "Use an https:// address."),
      },
    ],
  },
  {
    id: "limits",
    title: "Limits",
    fields: [
      { key: "concurrency", label: "Concurrency", type: "number", min: 1, max: 16, validate: (v) => (Number(v) > 8 ? "Your plan allows up to 8 at once." : null) },
      { key: "region", label: "Region", type: "select", disabled: "Pinned by the data residency rule.", options: [{ value: "eu", label: "EU (Frankfurt)" }, { value: "us", label: "US (Virginia)" }] },
      { key: "logs", label: "Keep full logs", type: "switch", hint: "Logs are kept for 30 days." },
    ],
  },
];

export default function InspectorStatesExample() {
  const [values, setValues] = useState<InspectorValues>({
    name: "",
    id: "step_webhook_7f3a",
    endpoint: "http://hooks.example.com/tickets",
    concurrency: 12,
    region: "eu",
    logs: true,
  });
  const problems = SECTIONS.flatMap((s) => s.fields).filter((f) => f.validate?.(values[f.key] ?? null, values)).length;

  return (
    <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-[300px_300px] lg:justify-center">
      <InspectorPanel
        aria-label="Webhook step inspector"
        className="h-[520px]"
        sections={SECTIONS}
        values={values}
        defaults={{ concurrency: 4, logs: false }}
        onChange={(key, value) => setValues((v) => ({ ...v, [key]: value }))}
        title="Webhook step"
        subtitle={problems ? `${problems} ${problems === 1 ? "problem" : "problems"} to fix before publishing` : "Ready to publish"}
      />
      <InspectorPanel aria-label="Empty inspector" className="h-[240px] sm:h-[520px]" sections={SECTIONS} values={null} onChange={() => {}} title="Inspector" empty="Select a step to see its settings. Shift-click to select several." />
    </div>
  );
}
