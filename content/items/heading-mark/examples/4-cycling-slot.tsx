"use client";

import { HeadingMarkCycle } from "@/components/ui/some-uiux/heading-mark";
import { CANVASLY, PAGEBOOK, TICKETRY } from "./marks";

export const title = "One slot that cycles";

const MARKS = [CANVASLY, PAGEBOOK, TICKETRY];

export default function CyclingSlotExample() {
  return (
    <p className="text-[40px] font-semibold tracking-tight">
      Works with <HeadingMarkCycle marks={MARKS} />
    </p>
  );
}
