"use client";

import { useState } from "react";
import { ModelOrbit } from "@/components/ui/some-uiux/illustrations/model-orbit";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED } from "@/components/docs/example-kit";

export const title = "Model Orbit";

const MODELS = ["Atlas", "Nova", "Lumen", "Fern", "Gale", "Deepline", "Quill"].map((name) => ({ name }));

export default function ModelOrbitExample() {
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false);
  const [active, setActive] = useState("Atlas");
  return (
    <>
      <div className="py-4">
        <ModelOrbit models={MODELS} size="lg" hubLabel="Agent" caption={`Routing to ${active}`} onActiveChange={setActive} spin={still ? 0 : 64} paused={paused} />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={paused} className={`px-2.5 ${paused ? PRESSED : ""}`} onClick={() => setPaused((p) => !p)}>
            Pause the orbit
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={still} className={`px-2.5 ${still ? PRESSED : ""}`} onClick={() => setStill((p) => !p)}>
            Still ring
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
