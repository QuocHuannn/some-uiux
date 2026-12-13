"use client";

import { ClarifyChoice, type ClarifyOption } from "@/components/ui/some-uiux/clarify-choice/clarify-choice";

export const title = "One column";
export const flush = true;

const OPTIONS: ClarifyOption[] = [
  { id: "ag-2207", label: "AG-2207 · Fleet telemetry", detail: "Renews Feb 2, 2027" },
  { id: "ag-2213", label: "AG-2213 · Warehouse sensors", detail: "Renews Mar 18, 2027" },
  { id: "ag-2190", label: "AG-2190 · Support seats", detail: "Renews Aug 1, 2027" },
];

export default function ClarifyChoiceOneColumnExample() {
  return (
    <div className="flex justify-center px-4 py-10">
      <div className="w-full max-w-[460px]">
        <ClarifyChoice question="Harborview Freight has three open agreements. Which should I renew?" options={OPTIONS} columns={1} defaultValue="ag-2207" />
      </div>
    </div>
  );
}
