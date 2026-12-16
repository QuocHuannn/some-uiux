"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ResearchRun, type ResearchEvent } from "@/components/ui/some-uiux/research-run/research-run";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your pipeline";

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

const ANSWER = [
  "Heat makes steel rails expand, and when a rail has nowhere to go it can bend sideways, so operators slow trains on hot days to keep the risk low.[1]",
  "",
  "### What else slows things down",
  "- Overhead wires sag in the heat and need lower speeds to stay in contact with the train.[2]",
  "- Signal equipment in trackside cabinets can overheat and fail safe, which stops trains until it cools.[3]",
  "",
  "Newer lines use rails that are stretched and fixed at a higher neutral temperature, so they tolerate hotter days before limits apply.[1]",
].join("\n");

export default function ResearchRunPipeline() {
  const [mode, setMode] = useState("stream");
  const modeRef = useRef(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  return (
    <>
      <ResearchRun
        autoStart={false}
        style={{ "--su-research-height": "560px" } as CSSProperties}
        suggestions={["Why do some trains run late in very hot weather?"]}
        onAsk={async function* (question, _history, signal): AsyncGenerator<ResearchEvent> {
          yield { type: "plan", queries: ["rail buckling heat speed limits", "overhead line sag temperature"] };
          await wait(500, signal);
          yield { type: "searched", query: 0, results: 6 };
          yield { type: "source", query: 0, source: { id: "r1", title: "Why rails buckle and how lines prepare", domain: "trackside.example", url: "https://trackside.example/buckling", snippet: "Rails are laid stretched so they stay straight on hot days.", date: "2026-06" } };
          await wait(300, signal);
          yield { type: "searched", query: 1, results: 4 };
          yield { type: "source", query: 1, source: { id: "r2", title: "Overhead wires in a heatwave", domain: "powerlines.example", snippet: "Sagging wires lose contact at speed." } };
          yield { type: "source", query: 1, source: { id: "r3", title: "Signal cabinets and cooling", domain: "signalbox.example", snippet: "Electronics fail safe when they overheat." } };
          for (const p of [0.4, 0.8, 1]) {
            await wait(250, signal);
            for (const id of ["r1", "r2", "r3"]) yield { type: "read", id, progress: p };
          }
          const words = (question.includes("hot") ? ANSWER : `No scripted answer for that one, so here is the heat answer again.[1]\n\n${ANSWER}`).match(/\S+\s*/g) ?? [];
          for (let k = 0; k < words.length; k += 3) {
            if (modeRef.current === "fail" && k > 30) throw new Error("The model stopped responding. Try again in a moment.");
            yield { type: "text", delta: words.slice(k, k + 3).join("") };
            await wait(70, signal);
          }
          yield { type: "followUps", questions: ["Which rail lines handle heat best?"] };
          yield { type: "done" };
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next answer">
            <SegmentedControl
              aria-label="Next answer"
              size="sm"
              value={mode}
              onValueChange={setMode}
              options={[
                { value: "stream", label: "Streams to the end" },
                { value: "fail", label: "Fails midway" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
