"use client";

import { useState } from "react";
import { MagnetChips, type MagnetSuggestion } from "@/components/ui/some-uiux/magnet-chips/magnet-chips";
import { Button } from "@/components/ui/some-uiux/button";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Magnet Chips";

const SUGGESTIONS: MagnetSuggestion[] = [
  { id: "summarise", label: "Summarise this thread", prompt: "Summarise this thread in three lines, with who owes what by when." },
  { id: "reply", label: "Draft a reply", prompt: "Draft a short reply that accepts the new date and asks for the updated contract." },
  { id: "risks", label: "List the risks", prompt: "List the risks in this proposal, most likely first." },
  { id: "table", label: "Make it a table", prompt: "Turn the options in this thread into a table: option, cost, timeline." },
  { id: "tone", label: "Softer tone", prompt: "Rewrite my last message in a softer tone, keeping the deadline." },
];

export default function MagnetChipsExample() {
  const [value, setValue] = useState("");
  const [magnet, setMagnet] = useState(true);
  return (
    <>
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 py-2">
        <MagnetChips suggestions={SUGGESTIONS} value={value} onValueChange={setValue} magnet={magnet} />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={magnet} onPressedChange={setMagnet}>
              Lean toward the pointer
            </Toggle>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => setValue("")}>
              Clear
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
