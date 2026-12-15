"use client";

import { useEffect, useState } from "react";
import { ModelCard } from "@/components/ui/some-uiux/model-card/model-card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { BENCHMARKS, MODELS } from "./demo-data";

export const title = "Model Card";

export default function ModelCardExample() {
  const [id, setId] = useState(MODELS[0].id);
  const [loading, setLoading] = useState(false);
  const [failNext, setFailNext] = useState(false);
  const [error, setError] = useState<string>();
  const model = MODELS.find((m) => m.id === id) ?? MODELS[0];

  // A pretend fetch of the details: a short load, then the card or an error.
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => {
      setLoading(false);
      if (failNext) {
        setFailNext(false);
        setError("The model catalog did not answer in time.");
      }
    }, 900);
    return () => clearTimeout(t);
  }, [loading, failNext]);

  const reload = () => {
    setError(undefined);
    setLoading(true);
  };

  return (
    <>
      <div className="mx-auto grid w-full max-w-[640px] gap-3">
        <SegmentedControl aria-label="Model" value={id} onValueChange={setId} options={MODELS.map((m) => ({ value: m.id, label: m.name.replace(/ (Pro|Max)$/, "") }))} className="max-w-full justify-self-start overflow-x-auto" />
        <ModelCard model={model} rivals={MODELS} benchmarks={BENCHMARKS} loading={loading} error={error} onRetry={reload} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Details">
            <Button variant="secondary" size="sm" onClick={reload}>
              Reload
            </Button>
          </PanelRow>
          <PanelRow label="Failure">
            <Switch checked={failNext} onCheckedChange={setFailNext} label="Fail the next load" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
