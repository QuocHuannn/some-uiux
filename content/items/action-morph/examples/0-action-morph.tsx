"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ActionMorph, type ActionMorphAction, type ActionMorphSubmission } from "@/components/ui/some-uiux/action-morph/action-morph";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Action Morph";
export const flush = true;

const glyph = (d: ReactNode) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);
const Spark = glyph(<path d="M8 2.25c.35 2.6 1.15 3.4 3.75 3.75C9.15 6.35 8.35 7.15 8 9.75 7.65 7.15 6.85 6.35 4.25 6 6.85 5.65 7.65 4.85 8 2.25ZM12 10.25c.18 1.15.6 1.57 1.75 1.75-1.15.18-1.57.6-1.75 1.75-.18-1.15-.6-1.57-1.75-1.75 1.15-.18 1.57-.6 1.75-1.75Z" />);
const Page = glyph(
  <>
    <path d="M4.25 2.75h5l2.5 2.5v8a.75.75 0 0 1-.75.75H4.25a.75.75 0 0 1-.75-.75V3.5a.75.75 0 0 1 .75-.75Z" />
    <path d="M6 8.25h4M6 10.75h2.5" />
  </>,
);
const Gauge = glyph(
  <>
    <path d="M2.75 11.25a5.25 5.25 0 1 1 10.5 0" />
    <path d="m8 11.25 2.25-3" />
    <path d="M2.75 13.25h10.5" />
  </>,
);

const ICON: Record<string, ReactNode> = { prompt: Spark, note: Page, eval: Gauge };

const ACTIONS: ActionMorphAction[] = [
  {
    id: "prompt",
    label: "Prompt",
    description: "Save a reusable prompt",
    icon: Spark,
    shortcut: "p",
    composer: { title: "New prompt", placeholder: "Summarize this thread in three bullets", submitLabel: "Save prompt", successLabel: "Prompt saved", emptyHint: "Write the prompt first" },
  },
  {
    id: "note",
    label: "Note",
    description: "Only you can see it",
    icon: Page,
    shortcut: "n",
    composer: { title: "New note", placeholder: "Jot it down", multiline: true, submitLabel: "Save note", successLabel: "Note saved", emptyHint: "The note is empty" },
  },
  {
    id: "eval",
    label: "Eval run",
    description: "Score the bot on a test set",
    icon: Gauge,
    shortcut: "e",
    composer: {
      title: "New eval run",
      placeholder: "Refund answers v3",
      choices: { label: "Test set", options: ["Smoke", "Regression", "Full"] },
      submitLabel: "Start run",
      successLabel: "Eval run queued",
      emptyHint: "Name the run first",
    },
  },
];

interface Row {
  id: string;
  kind: string;
  text: string;
  meta: string;
}

const START: Row[] = [
  { id: "r1", kind: "eval", text: "Tone check after the March update", meta: "Regression · 94%" },
  { id: "r2", kind: "prompt", text: "Answer refund questions with the policy link first", meta: "Prompt · 2 vars" },
  { id: "r3", kind: "note", text: "Escalations spike on Mondays; staff the queue earlier", meta: "Note · yesterday" },
  { id: "r4", kind: "eval", text: "Smoke test for the new retrieval index", meta: "Smoke · 100%" },
];

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function ActionMorphExample() {
  const [corner, setCorner] = useState<"end" | "start">("end");
  const [save, setSave] = useState<"works" | "fails">("works");
  const [rows, setRows] = useState(START);
  const mode = useRef(save);
  const n = useRef(0);
  useEffect(() => {
    mode.current = save;
  }, [save]);

  const onSubmit = async ({ action, text, choice }: ActionMorphSubmission) => {
    await wait(1000);
    if (mode.current === "fails") throw new Error("Network error");
    n.current += 1;
    const meta = action === "eval" ? `${choice} · queued` : action === "note" ? "Note · just now" : "Prompt · just now";
    setRows((r) => [{ id: `new-${n.current}`, kind: action, text, meta }, ...r].slice(0, 6));
  };

  return (
    <>
      <div className="flex min-h-[500px] w-full items-center justify-center px-3 py-6 sm:px-6">
        <div className="relative flex min-h-[440px] w-full max-w-[520px] flex-col rounded-[14px] bg-card shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.04)]">
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-[14px] font-medium">Support bot</p>
              <p className="truncate text-[12px] text-muted-foreground">Workspace activity</p>
            </div>
            <span className="flex-none text-[12px] text-muted-foreground tabular-nums">{rows.length} items</span>
          </div>
          <ul className="divide-y divide-border pb-20">
            {rows.map((r) => (
              <li key={r.id} data-su-m={r.id.startsWith("new-") ? "arrive" : undefined} className="flex min-w-0 items-center gap-3 px-4 py-2.5">
                <span aria-hidden="true" className="grid size-7 flex-none place-items-center rounded-[8px] bg-muted text-muted-foreground [&_svg]:size-4">
                  {ICON[r.kind]}
                </span>
                <span className="min-w-0 flex-1 truncate text-[13.5px]">{r.text}</span>
                <span className="hidden flex-none text-[12px] text-muted-foreground tabular-nums sm:inline">{r.meta}</span>
              </li>
            ))}
          </ul>
          <div className={corner === "end" ? "absolute end-4 bottom-4" : "absolute start-4 bottom-4"}>
            <ActionMorph actions={ACTIONS} corner={corner} onSubmit={onSubmit} errorText="Couldn't save. Your draft is kept, try again." />
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Corner">
            <SegmentedControl
              aria-label="Corner"
              size="sm"
              value={corner}
              onValueChange={(v) => setCorner(v as "end" | "start")}
              options={[
                { value: "end", label: "End" },
                { value: "start", label: "Start" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Next save">
            <SegmentedControl
              aria-label="Next save"
              size="sm"
              value={save}
              onValueChange={(v) => setSave(v as "works" | "fails")}
              options={[
                { value: "works", label: "Succeeds" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
