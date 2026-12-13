"use client";

import { HeadingMarkGroup } from "@/components/ui/some-uiux/heading-mark";
import { CANVASLY, PAGEBOOK, TICKETRY } from "./marks";

export const title = "Row, stack and hand";

const MARKS = [CANVASLY, PAGEBOOK, TICKETRY];

export default function RowStackHandExample() {
  return (
    <div className="grid w-full gap-6 text-[28px] font-semibold tracking-tight">
      <p>Row: <HeadingMarkGroup marks={MARKS} variant="row" /></p>
      <p>Stack: <HeadingMarkGroup marks={MARKS} variant="stack" /></p>
      <p>Hand: <HeadingMarkGroup marks={MARKS} variant="hand" /></p>
    </div>
  );
}
