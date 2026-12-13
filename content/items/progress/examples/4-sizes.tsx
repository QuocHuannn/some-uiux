"use client";

import { Progress } from "@/components/ui/some-uiux/progress";

export const title = "Value label";

export default function ProgressValueLabelExample() {
  return (
    <div className="pt-6 pb-[25px] grid w-full mx-auto max-w-[448px] gap-6 text-[12px] text-muted-foreground">
      <p className="-mb-[9px] text-center">Steps, currency and a locale through Intl</p>
      <Progress label="Setup" value={3} max={5} valueLabel="top" format={(v) => `${v} of 5 steps`} />
      <Progress
        label="Monthly budget"
        value={3.4}
        max={5}
        tone="warning"
        valueLabel="top"
        formatOptions={{ style: "currency", currency: "USD" }}
        locale="en-US"
      />
      <Progress
        label="Disk"
        value={62}
        tone="info"
        valueLabel="top"
        formatOptions={{ style: "percent", maximumFractionDigits: 0 }}
        locale="de-DE"
        helper="Value text follows the locale"
      />
    </div>
  );
}
