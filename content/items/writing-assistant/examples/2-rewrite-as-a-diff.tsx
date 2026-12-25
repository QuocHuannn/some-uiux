"use client";

import { useState } from "react";
import { WritingAssistant } from "@/components/ui/some-uiux/writing-assistant/writing-assistant";
import { sampleRespond } from "@/components/ui/some-uiux/writing-assistant/writing-assistant-utils";

export const title = "Rewrite as a diff";

export const SENTENCE = "We would like to inform you that the launch has been moved to next Thursday because the design review took a lot longer than we planned.";

export default function Example() {
  const [selection, setSelection] = useState(SENTENCE);
  return (
    <div className="grid place-items-center px-4 py-8">
      <WritingAssistant selection={selection} respond={sampleRespond} onAccept={(t) => setSelection(t)} onUndo={(o) => setSelection(o)} />
    </div>
  );
}
