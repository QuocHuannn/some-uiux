"use client";

import { useState } from "react";
import { MiddleTruncate } from "@/components/ui/some-uiux/text-clamp/text-clamp";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Middle truncation";

const FILES = [
  { name: "support-tickets-2026-11-sample-1200-cleaned.jsonl", size: "4.8 MB" },
  { name: "support-tickets-2026-11-sample-1200-raw.jsonl", size: "6.1 MB" },
  { name: "eval-report-prompt-v14-vs-v13-2026-12-08-final.pdf", size: "812 KB" },
  { name: "eval-report-prompt-v14-vs-v13-2026-12-08-draft.pdf", size: "790 KB" },
  { name: "notes.md", size: "2 KB" },
];

const IDS = [
  { label: "Run", value: "run_01JEZ8K4M2Q7RVXT9B3N6CFHWD" },
  { label: "Checkpoint", value: "ckpt-ft-support-small-2026-12-01-step-4800" },
  { label: "Trace", value: "https://traces.example.com/projects/support-bot/runs/01JEZ8K4M2Q7/spans/answer" },
];

const WIDTHS = [
  { value: "100", label: "Full" },
  { value: "70", label: "70%" },
  { value: "45", label: "45%" },
];

const FileGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true" className="size-4 flex-none text-muted-foreground">
    <path d="M4 1.75h5.25L12.5 5v9.25H4z" />
    <path d="M9 1.75V5.25h3.5" />
  </svg>
);

export default function MiddleTruncationExample() {
  const [width, setWidth] = useState("100");

  return (
    <>
      <div className="mx-auto w-full max-w-[560px] py-2">
        <div className="flex flex-col gap-6" style={{ maxWidth: `${width}%` }}>
          <section className="flex flex-col gap-1.5">
            <h3 className="text-[13px] font-medium">Attachments</h3>
            <ul className="divide-y overflow-hidden rounded-lg border bg-card">
              {FILES.map((f) => (
                <li key={f.name} className="flex items-center gap-2.5 px-3 py-2 text-[13px]">
                  <FileGlyph />
                  {/* Keep the date, the variant and the extension: the names only differ at the end. */}
                  <MiddleTruncate keepEnd={20} className="flex-1">
                    {f.name}
                  </MiddleTruncate>
                  <span className="flex-none text-xs text-muted-foreground tabular-nums">{f.size}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-col gap-1.5">
            <h3 className="text-[13px] font-medium">Identifiers</h3>
            <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-lg border bg-card px-3 py-2.5 text-[13px]">
              {IDS.map((row) => (
                <div key={row.label} className="contents">
                  <dt className="text-muted-foreground">{row.label}</dt>
                  <dd className="min-w-0 font-mono text-[12.5px]">
                    <MiddleTruncate>{row.value}</MiddleTruncate>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Width">
            <SegmentedControl aria-label="Width" size="sm" value={width} onValueChange={setWidth} options={WIDTHS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
