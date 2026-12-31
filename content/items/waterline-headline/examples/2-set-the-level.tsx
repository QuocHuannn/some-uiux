"use client";

import { useState } from "react";
import { WaterlineHeadline } from "@/components/ui/some-uiux/waterline-headline/waterline-headline";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Set the level";
export const flush = true;

const WORDS = {
  en: { text: "68% full", dir: "ltr" },
  ar: { text: "الخزان ممتلئ", dir: "rtl" },
  vi: { text: "Hồ gần đầy", dir: "ltr" },
} as const;
type Lang = keyof typeof WORDS;
const percent = (v: number) => `${Math.round(v * 100)}%`;

export default function SetTheLevelExample() {
  const [level, setLevel] = useState(0.68);
  const [strength, setStrength] = useState(0.5);
  const [lang, setLang] = useState<Lang>("en");
  const [paused, setPaused] = useState(false);
  const word = WORDS[lang];

  return (
    <>
      <div lang={lang} dir={word.dir}>
        <WaterlineHeadline
          as="h3"
          title={lang === "en" ? `${Math.round(level * 100)}% full` : word.text}
          level={level}
          strength={strength}
          color="chart-1"
          paused={paused}
          titleClassName="text-center leading-[1.15] tabular-nums"
          className="px-6 pt-16 pb-20"
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Level">
            <div className="w-48">
              <Slider aria-label="Level" size="sm" value={level} onValueChange={setLevel} min={0} max={1} step={0.01} formatValue={percent} />
            </div>
          </PanelRow>
          <PanelRow label="Colour">
            <div className="w-48">
              <Slider aria-label="Colour strength" size="sm" value={strength} onValueChange={setStrength} min={0.1} max={0.9} step={0.05} formatValue={percent} />
            </div>
          </PanelRow>
          <PanelRow label="Language">
            <SegmentedControl
              aria-label="Language"
              size="sm"
              value={lang}
              onValueChange={(v) => setLang(v as Lang)}
              options={[
                { value: "en", label: "English" },
                { value: "ar", label: "Arabic" },
                { value: "vi", label: "Vietnamese" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={paused} className={paused ? PRESSED : UNPRESSED} onClick={() => setPaused((p) => !p)}>
            Pause
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
