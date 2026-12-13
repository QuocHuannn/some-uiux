"use client";

import { QuotaBanner } from "@/components/ui/some-uiux/quota-banner/quota-banner";

export const title = "Warning and out";

const noop = () => {};

export default function QuotaLevelsExample() {
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4">
      <QuotaBanner used={412} limit={500} unit="credits" resetsIn="on Jan 1" onUpgrade={noop} onDismiss={noop} />
      <QuotaBanner used={50} limit={50} unit="images" plan="Starter" resetsIn="tomorrow at 9:00" onUpgrade={noop} upgradeLabel="Upgrade to Studio" onFallback={noop} fallbackLabel="Use the draft model" fallbackNote="Draft quality, no daily limit" />
    </div>
  );
}
