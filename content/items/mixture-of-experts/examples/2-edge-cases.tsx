"use client";

import { useState } from "react";
import { MixtureOfExperts, type MoeExpert } from "@/components/ui/some-uiux/mixture-of-experts/mixture-of-experts";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const TWO: MoeExpert[] = [{ name: "Left" }, { name: "Right" }];
const TWELVE: MoeExpert[] = ["Alpha", "Bravo", "Cedar", "Delta", "Ember", "Fjord", "Grove", "Harbor", "Iris", "Juniper", "Kelp", "Lumen"].map((name) => ({ name }));
const SIZES = { total: 480, shared: 6, perExpert: 14 };
const WORDS = "the night shift closed every ticket before sunrise and nobody noticed".split(" ").map((w, i) => ({ text: i === 0 ? w : ` ${w}` }));

export default function MixtureOfExpertsEdgeCases() {
  const [kind, setKind] = useState("two");
  return (
    <>
      {kind === "two" && <MixtureOfExperts key="two" className="mx-auto" experts={TWO} tokens={WORDS} parameters={SIZES} defaultTopK={1} />}
      {kind === "twelve" && <MixtureOfExperts key="twelve" className="mx-auto" experts={TWELVE} tokens={WORDS} parameters={SIZES} capacityFactor={1.25} />}
      {kind === "paused" && <MixtureOfExperts key="paused" className="mx-auto" defaultPaused />}
      {kind === "empty" && <MixtureOfExperts key="empty" className="mx-auto" experts={TWELVE} parameters={SIZES} tokens={[]} />}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "two", label: "Two experts" },
                { value: "twelve", label: "Twelve experts" },
                { value: "paused", label: "Paused" },
                { value: "empty", label: "No tokens" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
