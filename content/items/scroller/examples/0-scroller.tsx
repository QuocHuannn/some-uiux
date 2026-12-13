"use client";

import { useState } from "react";
import { Scroller } from "@/components/ui/some-uiux/scroller/scroller";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Scroller";
export const flush = true;

const LOG = [
  ["09:41:02", "info", "Run 4821 queued on worker pool eu-1"],
  ["09:41:02", "info", "Loaded agent config support-triage@v12"],
  ["09:41:03", "info", "Fetched 24 open tickets from the inbox"],
  ["09:41:04", "info", "Embedding 24 tickets (1,912 tokens)"],
  ["09:41:05", "info", "Retrieved 6 policy passages for ticket #3318"],
  ["09:41:06", "warn", "Ticket #3320 has no customer email, skipped"],
  ["09:41:07", "info", "Classified 23 tickets: 9 billing, 8 bug, 6 how-to"],
  ["09:41:08", "info", "Checked 6 drafts against the tone guide"],
  ["09:41:09", "info", "Drafted 6 replies for how-to tickets"],
  ["09:41:10", "info", "Queued 6 drafts for human review"],
  ["09:41:11", "info", "Tool call: lookup_invoice(INV-20931) in 312 ms"],
  ["09:41:12", "info", "Tool call: lookup_invoice(INV-20944) in 287 ms"],
  ["09:41:14", "error", "lookup_invoice(INV-20950) timed out after 5 s, retrying"],
  ["09:41:20", "info", "lookup_invoice(INV-20950) succeeded on retry"],
  ["09:41:22", "info", "Escalated 3 bug tickets to the on-call channel"],
  ["09:41:23", "info", "Wrote 23 labels back to the inbox"],
  ["09:41:23", "info", "Posted a summary to #support-ops"],
  ["09:41:23", "info", "Recorded 23 decisions in the audit log"],
  ["09:41:24", "info", "Released worker eu-1/7"],
  ["09:41:24", "info", "Run 4821 finished in 22.4 s, 14,388 tokens, $0.041"],
] as const;

const PROMPTS = [
  "Summarize this week's churn",
  "Draft a refund reply",
  "Explain the latency spike",
  "Compare model costs",
  "Write release notes",
  "Find duplicate tickets",
  "Plan the Q1 roadmap",
];

const TONE = { info: "text-muted-foreground", warn: "text-amber-700 dark:text-amber-300", error: "text-red-700 dark:text-red-300" } as const;

export default function ScrollerExample() {
  const [fade, setFade] = useState("32");
  const [buttons, setButtons] = useState(true);
  const [scrollbar, setScrollbar] = useState("show");
  const f = Number(fade);

  return (
    <div className="mx-auto grid w-full max-w-[640px] gap-6 px-4 py-8 sm:px-6">
      <section className="grid gap-2">
        <h3 className="text-[13px] font-medium">
          Run log
        </h3>
        <Scroller
          label="Run log"
          fade={f}
          buttons={buttons}
          hideScrollbar={scrollbar === "hide"}
          className="h-56 rounded-xl border bg-card"
          viewportClassName="py-2"
        >
          <ol className="grid font-mono text-[12px] leading-5">
            {LOG.map(([t, level, msg], i) => (
              <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 px-3 py-0.5">
                <span className="text-muted-foreground tabular-nums">{t}</span>
                <span className={level === "info" ? "text-foreground" : TONE[level]}>{msg}</span>
              </li>
            ))}
          </ol>
        </Scroller>
      </section>

      <section className="grid gap-2">
        <h3 className="text-[13px] font-medium">Suggested prompts</h3>
        <Scroller orientation="horizontal" label="Suggested prompts" fade={f} buttons={buttons} hideScrollbar={scrollbar === "hide"} viewportClassName="py-1">
          <ul className="flex w-max gap-2 px-px">
            {PROMPTS.map((p) => (
              <li key={p}>
                <button
                  type="button"
                  className="h-8 cursor-pointer rounded-full border bg-card px-3.5 text-[13px] whitespace-nowrap transition-colors duration-(--su-dur-fast) hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
                >
                  {p}
                </button>
              </li>
            ))}
          </ul>
        </Scroller>
      </section>

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Fade">
            <SegmentedControl
              aria-label="Fade"
              size="sm"
              value={fade}
              onValueChange={setFade}
              options={[
                { value: "0", label: "Off" },
                { value: "16", label: "16px" },
                { value: "32", label: "32px" },
                { value: "56", label: "56px" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Scrollbar">
            <SegmentedControl
              aria-label="Scrollbar"
              size="sm"
              value={scrollbar}
              onValueChange={setScrollbar}
              options={[
                { value: "show", label: "Show" },
                { value: "hide", label: "Hide" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Buttons">
            <Switch aria-label="Arrow buttons" checked={buttons} onCheckedChange={setButtons} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
