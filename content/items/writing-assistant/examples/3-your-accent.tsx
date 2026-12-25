"use client";

import type { CSSProperties } from "react";
import { WritingAssistant } from "@/components/ui/some-uiux/writing-assistant/writing-assistant";
import { sampleRespond } from "@/components/ui/some-uiux/writing-assistant/writing-assistant-utils";
import { SENTENCE } from "./2-rewrite-as-a-diff";

export const title = "Your accent";

export default function Example() {
  return (
    <div className="grid gap-5 px-4 py-8 @xl:grid-cols-2">
      <div className="grid place-items-center" style={{ "--su-accent": "#d97706" } as CSSProperties}>
        <WritingAssistant name="Scribe" tagline="Notes and replies" selection={SENTENCE} respond={sampleRespond} />
      </div>
      <div className="grid place-items-center" style={{ "--su-accent": "#4f46e5" } as CSSProperties}>
        <WritingAssistant name="Editor" tagline="Tone and clarity" />
      </div>
    </div>
  );
}
