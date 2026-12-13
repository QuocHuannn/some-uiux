"use client";

import { OpenInAi } from "@/components/ui/some-uiux/blocks/site/open-in-ai";
import { PROMPT } from "./relaybox";

export const title = "Too long for a link";

// A prompt over 6,000 characters once encoded: Open in copies it, then opens the app's new chat.
const LONG = PROMPT + "\n" + Array(220).fill("- Read the notes for this step.").join("\n") + "\n";

export default function TooLongExample() {
  return (
    <div className="w-full max-w-[560px] px-4 py-8">
      <OpenInAi prompt={LONG} foldLines={4} />
    </div>
  );
}
