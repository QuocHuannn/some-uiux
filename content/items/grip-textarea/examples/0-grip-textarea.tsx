"use client";

import { useState } from "react";
import { GripTextarea } from "@/components/ui/some-uiux/grip-textarea/grip-textarea";

export const title = "Grip Textarea";

export default function GripTextareaExample() {
  const [text, setText] = useState(
    "Please leave the crates in the covered porch, not on the lawn. The gate sticks: lift it a little as you push.\n\nIf nobody answers, the neighbour at number 14 has a key and knows you are coming. The dog is loud but friendly, and she will be inside after nine.\n\nThe empties from last week are stacked by the side door.",
  );
  return (
    <div className="mx-auto w-full max-w-[440px] py-6">
      <GripTextarea label="Note for the driver" hint="Shown on the driver's phone at your stop." value={text} onChange={(e) => setText(e.target.value)} />
    </div>
  );
}
