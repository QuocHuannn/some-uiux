"use client";

import { useRef, useState } from "react";
import { ProductReviews } from "@/components/ui/some-uiux/product-reviews/product-reviews";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "First review, on a bad line";
export const flush = true;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function FirstReviewExample() {
  const [line, setLine] = useState("drops");
  const sent = useRef(0);
  const send = async () => {
    await wait(800);
    // Drops the first one, so the form shows what it does with your words.
    if (line === "drops" && sent.current++ === 0) throw new Error("offline");
  };
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- must work outside Next.js */}
          <img src="/demo/stationery/washi-tape.webp" alt="Three rolls of paper tape in green, yellow and pink" width={72} height={72} className="size-18 rounded-[10px] border border-border object-cover" />
          <div>
            <p className="text-[16px] font-semibold tracking-[-0.01em]">Paper tape, set of three</p>
            <p className="mt-0.5 text-[13.5px] text-muted-foreground">New this week</p>
          </div>
        </div>
        <SegmentedControl
          size="sm"
          aria-label="Connection in this demo"
          value={line}
          onValueChange={(v) => {
            setLine(v);
            sent.current = 0;
          }}
          options={[
            { value: "drops", label: "Drops once" },
            { value: "good", label: "Good line" },
          ]}
        />
      </div>
      <ProductReviews label="Reviews of the paper tape" reviews={[]} onSubmit={send} author="Maya" maxPhotos={3} />
    </div>
  );
}
