"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ThreadedSentence, type ThreadedPicture } from "@/components/ui/some-uiux/threaded-sentence/threaded-sentence";

export const title = "A house that runs on the sun";
export const flush = true;

const RAYS = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2;
  const at = (r: number) => `${(462 + Math.cos(a) * r).toFixed(1)} ${(72 + Math.sin(a) * r).toFixed(1)}`;
  return { d: `M${at(42)}L${at(56)}`, width: 6 };
});

/** `house` is named by no word, so it is drawn without a thread. */
const HOUSE: ThreadedPicture = {
  width: 560,
  height: 300,
  parts: [
    {
      id: "house",
      color: "var(--chart-2)",
      paths: [
        { d: "M158 152V268", width: 7 },
        { d: "M338 152V268", width: 7 },
        { d: "M26 270H536", width: 6 },
      ],
    },
    {
      id: "sun",
      color: "var(--chart-4)",
      move: { by: "turn", amount: 70, origin: [462, 72] },
      paths: [{ d: "M462 44A28 28 0 1 1 461.900 44Z", fill: 0.4 }, { d: "M462 44A28 28 0 1 1 461.900 44Z", width: 8 }, ...RAYS],
    },
    {
      id: "lamp",
      color: "var(--chart-5)",
      move: { by: "swing", amount: 14, origin: [248, 150], seconds: 1.8 },
      paths: [
        { d: "M224 214L196 262H300L272 214Z", fill: 0.16, color: "var(--chart-4)" },
        { d: "M248 150V190", width: 4 },
        { d: "M216 212C218 184 278 184 280 212Z", width: 7 },
      ],
    },
    {
      id: "roof",
      color: "var(--chart-1)",
      move: { by: "shift", amount: [0, -7], seconds: 1.3 },
      paths: [
        { d: "M248 76L132 160", width: 11 },
        { d: "M248 76L364 160", width: 11 },
        { d: "M268 68L370 142", width: 7, color: "color-mix(in oklab, var(--chart-1) 70%, var(--chart-3))" },
        { d: "M286 81L280 90", width: 4 },
        { d: "M312 100L306 109", width: 4 },
        { d: "M338 119L332 128", width: 4 },
      ],
    },
    {
      id: "battery",
      color: "var(--chart-3)",
      move: { by: "grow", amount: [0.05, 0.09], origin: [90, 266], seconds: 1.1 },
      paths: [
        { d: "M116 190V256C116 262 112 266 106 266H74C68 266 64 262 64 256V188C64 182 68 178 74 178H106C112 178 116 182 116 190Z", width: 7 },
        { d: "M84 168H96", width: 7 },
        { d: "M78 250H102", width: 9 },
        { d: "M78 233H102", width: 9 },
        { d: "M78 216H102", width: 9 },
      ],
    },
    {
      id: "car",
      color: "color-mix(in oklab, var(--chart-1) 45%, var(--chart-5))",
      move: { by: "shift", amount: [0, -4], seconds: 0.5 },
      paths: [
        { d: "M446 192H470C478 192 482 195 486 202L496 220C510 222 516 228 516 238V254H384V240C384 228 392 222 408 220L422 202C427 194 434 192 446 192Z", fill: 0.18 },
        { d: "M446 192H470C478 192 482 195 486 202L496 220C510 222 516 228 516 238V254H384V240C384 228 392 222 408 220L422 202C427 194 434 192 446 192Z", width: 7 },
        { d: "M412 221H494", width: 4 },
        { d: "M414 242A12 12 0 1 1 413.900 242Z", width: 7 },
        { d: "M486 242A12 12 0 1 1 485.900 242Z", width: 7 },
        { d: "M338 216C358 216 350 244 384 242", width: 4 },
      ],
    },
  ],
};

export default function AHouseThatRunsOnTheSun() {
  const [part, setPart] = useState<string | null>(null);
  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8">
      <ThreadedSentence
        text="The [sun] lands on the [roof] and the [battery] keeps what is left over. At night it lights the [kitchen|lamp] and fills the [car]."
        picture={HOUSE}
        value={part}
        onValueChange={setPart}
        textClassName="text-[clamp(22px,5.2cqi,36px)] font-medium"
      />
      <div className="mt-6 max-w-full overflow-x-auto">
        <SegmentedControl
          size="sm"
          aria-label="Time of day"
          value={part ?? "off"}
          onValueChange={(v) => setPart(v === "off" ? null : v)}
          options={[
            { value: "sun", label: "Noon" },
            { value: "battery", label: "Evening" },
            { value: "car", label: "Night" },
            { value: "off", label: "Still" },
          ]}
        />
      </div>
    </div>
  );
}
