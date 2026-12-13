"use client";

import { useState } from "react";
import { Whiteboard, type BoardDoc } from "@/components/ui/some-uiux/ai-whiteboard/ai-whiteboard";
import { demoDoc } from "@/components/ui/some-uiux/ai-whiteboard/whiteboard-demo-data";

export const title = "AI whiteboard";

export default function Example() {
  const [doc, setDoc] = useState<BoardDoc>(demoDoc);
  return <Whiteboard doc={doc} onChange={setDoc} />;
}
