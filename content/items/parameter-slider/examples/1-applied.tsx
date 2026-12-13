"use client";

import { ParameterSlider, type ParameterSpec } from "@/components/ui/some-uiux/parameter-slider/parameter-slider";

export const title = "Applied, in a past turn";

const PARAMS: ParameterSpec[] = [
  { id: "discount", label: "Launch discount", min: 0, max: 50, step: 5, value: 20, unit: "%" },
  { id: "days", label: "Offer length", min: 1, max: 30, value: 7, unit: " days" },
  { id: "cap", label: "Redemptions", min: 100, max: 5000, step: 100, value: 1000 },
];

export default function AppliedExample() {
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col py-4">
      <ParameterSlider title="Spring offer" params={PARAMS} value={{ discount: 15, days: 7, cap: 1500 }} submitted />
    </div>
  );
}
