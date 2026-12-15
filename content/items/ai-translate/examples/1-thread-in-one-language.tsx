"use client";

import { useState } from "react";
import { AiTranslate, type AiTranslateLanguageCode } from "@/components/ui/some-uiux/ai-translate/ai-translate";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { THREAD, streamVersion } from "./demo-data";

export const title = "A thread in one language";

const READER: { value: AiTranslateLanguageCode | "original"; label: string }[] = [
  { value: "original", label: "As written" },
  { value: "en", label: "English" },
  { value: "de", label: "Deutsch" },
  { value: "ar", label: "العربية" },
];

export default function ThreadExample() {
  const [preferred, setPreferred] = useState<AiTranslateLanguageCode | "original">("original");
  // Each message keeps its own choice until the reader sets a preference for the whole thread again.
  const [overrides, setOverrides] = useState<Record<string, AiTranslateLanguageCode>>({});

  return (
    <>
      <div className="mx-auto grid w-full max-w-[620px] gap-3">
        {THREAD.map((m) => (
          <AiTranslate
            key={m.id}
            text={m.versions[m.lang]!}
            sourceLanguage={m.lang}
            languages={["en", "de", "ja", "ar"]}
            author={m.author}
            timestamp={m.timestamp}
            value={overrides[m.id] ?? (preferred === "original" ? m.lang : preferred)}
            onValueChange={(lang) => setOverrides((o) => ({ ...o, [m.id]: lang }))}
            translate={(request) => streamVersion(m.versions, request)}
          />
        ))}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Read in">
            <SegmentedControl
              aria-label="Read the thread in"
              size="sm"
              value={preferred}
              onValueChange={(v) => {
                setPreferred(v as AiTranslateLanguageCode | "original");
                setOverrides({});
              }}
              options={READER}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
