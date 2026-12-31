"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SignalHeadline } from "@/components/ui/some-uiux/signal-headline/signal-headline";

export const title = "Changing words";

const STATIONS = [
  { value: "88.4", name: "Harbour weather", text: "Wind south-west 4, rain before six." },
  { value: "93.1", name: "Đêm yên tĩnh", text: "Piano và những lá thư dài." },
  { value: "101.7", name: "إذاعة الفجر", text: "أخبار الصباح والموسيقى." },
];

export default function ChangingWordsExample() {
  const [at, setAt] = useState("88.4");
  const station = STATIONS.find((s) => s.value === at) ?? STATIONS[0];
  const rtl = station.value === "101.7";
  return (
    <div className="mx-auto flex min-h-[17rem] w-full max-w-[40rem] flex-col justify-between gap-8 rounded-2xl border bg-card p-6 sm:p-8">
      <div dir={rtl ? "rtl" : "ltr"}>
        <p className="text-[13.5px] text-muted-foreground tabular-nums">{station.value} MHz</p>
        <SignalHeadline as="h3" duration={1000} className="mt-2 text-[clamp(2.4rem,8vw,4rem)] leading-[1.15] font-semibold tracking-[-0.03em]">
          {station.name}
        </SignalHeadline>
        <p className="mt-2 text-[15px] text-muted-foreground">{station.text}</p>
      </div>
      <SegmentedControl aria-label="Station" value={at} onValueChange={(v) => setAt(v)} options={STATIONS.map((s) => ({ value: s.value, label: s.value }))} />
    </div>
  );
}
