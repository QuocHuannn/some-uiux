"use client";

import { useId, useState, type FormEvent } from "react";
import { SandText } from "@/components/ui/some-uiux/sand-text/sand-text";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Sand Text";
export const flush = true;

type Tint = "ink" | "ochre" | "tide";

/* Chart tokens, so the tints follow the theme. */
const TINTS: Record<Tint, string[] | undefined> = {
  ink: undefined,
  ochre: ["var(--chart-4)", "var(--chart-5)"],
  tide: ["var(--chart-1)", "var(--chart-3)"],
};

export default function SandTextExample() {
  const [word, setWord] = useState("Unwind");
  const [draft, setDraft] = useState("Unwind");
  const [tint, setTint] = useState<Tint>("ink");
  const [grain, setGrain] = useState("2.5");
  const inputId = useId();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next = draft.trim();
    if (next) setWord(next);
  };

  return (
    <>
      <div className="grid justify-items-center gap-5 px-4 py-10 sm:py-14">
        <section className="w-full max-w-[560px] rounded-[16px] border border-border bg-card px-5 pt-6 pb-5 text-center">
          <p className="text-[12px] font-medium tracking-wide text-muted-foreground uppercase">Low Tide Retreat</p>
          <SandText text={word} as="h3" grain={Number(grain)} colors={TINTS[tint]} className="mt-2 text-[clamp(2.75rem,13vw,5.25rem)]" />
          <p className="mt-1 text-[13.5px] text-muted-foreground">Two quiet days by the water. Drag across the word to scoop it.</p>
        </section>
        <form onSubmit={submit} className="flex w-full max-w-[360px] items-end gap-2">
          <div className="grid min-w-0 flex-1 gap-1.5 text-left">
            <label htmlFor={inputId} className="text-[12.5px] text-muted-foreground">
              Your own word
            </label>
            <Input id={inputId} value={draft} maxLength={12} onChange={(e) => setDraft(e.currentTarget.value)} autoComplete="off" spellCheck={false} />
          </div>
          <Button type="submit" variant="secondary">
            Pour it
          </Button>
        </form>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Tint">
            <SegmentedControl
              aria-label="Tint"
              size="sm"
              value={tint}
              onValueChange={(v) => setTint(v as Tint)}
              options={[
                { value: "ink", label: "Text colour" },
                { value: "ochre", label: "Ochre" },
                { value: "tide", label: "Tide" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Grain">
            <SegmentedControl
              aria-label="Grain"
              size="sm"
              value={grain}
              onValueChange={setGrain}
              options={[
                { value: "2", label: "Fine" },
                { value: "2.5", label: "Medium" },
                { value: "4", label: "Coarse" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
