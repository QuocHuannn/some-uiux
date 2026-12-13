"use client";

import { useState } from "react";
import { Whiteboard, type BoardDoc } from "@/components/ui/some-uiux/ai-whiteboard/ai-whiteboard";
import { demoDocStacked } from "@/components/ui/some-uiux/ai-whiteboard/whiteboard-demo-data";

export const title = "On a phone";

export default function Example() {
  const [doc, setDoc] = useState<BoardDoc>(demoDocStacked);
  return (
    <div className="mx-auto w-full max-w-[390px]">
      <Whiteboard doc={doc} onChange={setDoc} />
    </div>
  );
}
