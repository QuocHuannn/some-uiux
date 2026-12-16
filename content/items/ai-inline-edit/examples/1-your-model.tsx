"use client";

import { useEffect, useRef, useState } from "react";
import { AiInlineEdit } from "@/components/ui/some-uiux/ai-inline-edit/ai-inline-edit";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your model";

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

export default function AiInlineEditYourModel() {
  const [mode, setMode] = useState("works");
  const modeRef = useRef(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  const [words, setWords] = useState<number | null>(null);
  return (
    <>
      <AiInlineEdit
        className="mx-auto"
        author={{ name: "Hana Sato" }}
        onSuggest={null}
        defaultDocument={{
          title: "Out of office",
          paragraphs: ["I'm away from Monday the 14th until Friday the 18th with limited access to email.", "For anything urgent about invoices please contact the finance desk, otherwise I'll get back to you as soon as I can when I'm back."],
        }}
        actions={[
          { id: "upper", label: "Capitalize every word", instruction: "Capitalize every word." },
          { id: "plain", label: "Plain and short", instruction: "Plain words, fewer of them." },
        ]}
        onRequestEdit={async (request, signal) => {
          await wait(700, signal);
          if (modeRef.current === "fails") throw new Error("The model timed out.");
          if (request.action === "upper") return request.text.replace(/\b[a-z]/g, (c) => c.toUpperCase());
          return request.text.replace(/with limited access to email/i, "and offline").replace(/as soon as I can when I'm back/i, "when I return").replace(/please /i, "");
        }}
        onChange={(doc) => setWords(doc.paragraphs.join(" ").split(/\s+/).filter(Boolean).length)}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next edit">
            <SegmentedControl
              aria-label="Next edit"
              size="sm"
              value={mode}
              onValueChange={setMode}
              options={[
                { value: "works", label: "Works" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="onChange">
            <span className="text-[12.5px] text-muted-foreground">{words === null ? "Nothing yet." : `${words} words`}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
