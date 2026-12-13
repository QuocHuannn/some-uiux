"use client";

import { useState } from "react";
import { TextClamp } from "@/components/ui/some-uiux/text-clamp/text-clamp";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Text clamp";

const SUMMARY =
  "The nightly eval compared three prompt versions on 1,200 support tickets. Version C resolved 87.4% of them without a handoff, up from 81.9% for the current prompt, and cut the average reply from 212 to 164 tokens. It still declines 3 refund questions it should answer, all about annual plans bought through a reseller; those cases are tagged for the next review. The run used 3.1M tokens and cost $18.40.";

const PROMPT =
  "You are the support assistant for a billing product. Answer in the customer's language, quote the plan and the invoice number when you use them, and never promise a refund: hand those cases to a person with a one-line summary of what was asked. Keep replies under 120 words unless the customer asks for steps.";

const RUNS = [
  { id: "run_8f21", title: "Re-rank retrieved passages by recency before the answer step on threads longer than 20 messages", tokens: "412k" },
  { id: "run_8f1c", title: "Billing prompt v14 on the reseller sample", tokens: "96k" },
  { id: "run_8e97", title: "Summarise every handoff note from November into one weekly digest per team and post it to the review queue", tokens: "1.2M" },
];

const WIDTHS = [
  { value: "100", label: "Full" },
  { value: "70", label: "70%" },
  { value: "45", label: "45%" },
];

export default function TextClampExample() {
  const [lines, setLines] = useState("3");
  const [width, setWidth] = useState("100");

  return (
    <>
      <div className="mx-auto w-full max-w-[560px] py-2">
        <div className="flex flex-col gap-6" style={{ maxWidth: `${width}%` }}>
          <section className="flex flex-col gap-1.5">
            <h3 className="text-[13px] font-medium">Run summary</h3>
            <TextClamp lines={Number(lines)} textClassName="text-[13.5px] leading-relaxed text-foreground/90">
              {SUMMARY}
            </TextClamp>
          </section>

          <section className="flex flex-col gap-1.5">
            <h3 className="text-[13px] font-medium">System prompt</h3>
            <TextClamp lines={2} fade className="rounded-lg border bg-muted/40 px-3 py-2.5" textClassName="font-mono text-[12.5px] leading-relaxed text-muted-foreground">
              {PROMPT}
            </TextClamp>
          </section>

          <section className="flex flex-col gap-1.5">
            <h3 className="text-[13px] font-medium">Handoff rule</h3>
            <TextClamp lines={2} textClassName="text-[13.5px] text-foreground/90">
              After 3 failed attempts, hand off to a person.
            </TextClamp>
            <p className="text-xs text-muted-foreground">Short enough to fit: no Show more.</p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h3 className="text-[13px] font-medium">Recent runs</h3>
            {/* Each row opens its run, so the full title is one tap away where the tooltip never shows. */}
            <ul className="divide-y overflow-hidden rounded-lg border bg-card">
              {RUNS.map((r) => (
                <li key={r.id}>
                  <a
                    href={`#${r.id}`}
                    className="flex items-center gap-3 px-3 py-2 text-[13px] transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
                  >
                    <span className="flex-none font-mono text-xs text-muted-foreground">{r.id}</span>
                    <TextClamp lines={1} expandable={false} className="flex-1">
                      {r.title}
                    </TextClamp>
                    <span className="flex-none text-xs text-muted-foreground tabular-nums">{r.tokens}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Summary lines">
            <SegmentedControl aria-label="Summary lines" size="sm" value={lines} onValueChange={setLines} options={["2", "3", "4"].map((v) => ({ value: v, label: v }))} />
          </PanelRow>
          <PanelRow label="Width">
            <SegmentedControl aria-label="Width" size="sm" value={width} onValueChange={setWidth} options={WIDTHS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
