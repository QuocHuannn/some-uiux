"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SaveState } from "@/components/ui/some-uiux/save-state/save-state";
import { ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit";
import { RichEditor, type RichAskRequest, type RichChipItem, type RichDetails } from "@/components/ui/some-uiux/rich-editor/rich-editor";
import { useRichAutosave } from "@/components/ui/some-uiux/rich-editor/rich-autosave";
import { cn } from "@/lib/some-uiux/utils";

export const title = "Rich Editor";

const DOC = `# Q3 field guide for the support team

Our median first reply went from **4h 10m** to **52m** this quarter. This guide says what changed, so new people can pick it up in a week.

## What we changed

- Every ticket gets a *first reply* within the hour, even if it only says what happens next
- Billing questions go to the [billing queue](/queues/billing) before anyone answers
- Weekend cover rotates; the rules are in [ref weekend-rota "Weekend rota" doc]

## This week

- [x] Move the refund macro into the shared library
- [ ] Rewrite the onboarding checklist with [mention mia "Mia Chen"]
- [ ] Pair new starters with a buddy for their first ten tickets

> A good first reply says what you will do and when. It does not need to solve the problem yet.

> [!WARNING]
> Refunds over $500 need a second approver. Ask in the billing queue before you promise one.

## Reply times by queue

| Queue | Median first reply | Tickets |
| --- | --- | --- |
| Billing | 38m | 412 |
| Accounts | 55m | 286 |
| Integrations | 1h 20m | 133 |

## The macro we use most

\`\`\`ts
const firstReply = (name: string, when: string) =>
  \`Hi \${name}, thanks for writing in. I am looking into this and will update you by \${when}.\`;
\`\`\`

---

1. Read the queue rules
2. Shadow two shifts
3. Take your first ten tickets with a buddy
`;

const PEOPLE: RichChipItem[] = [
  { id: "mia", label: "Mia Chen", description: "Support lead" },
  { id: "bruno", label: "Bruno Alves", description: "Billing" },
  { id: "keiko", label: "Keiko Tan", description: "Accounts" },
  { id: "omar", label: "Omar Haddad", description: "Integrations" },
];
const DOCS: RichChipItem[] = [
  { id: "weekend-rota", label: "Weekend rota", kind: "doc" },
  { id: "queue-rules", label: "Queue rules", kind: "doc" },
  { id: "refund-macro", label: "Refund macro", kind: "doc" },
];

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((res, rej) => {
    const t = setTimeout(res, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      rej(new DOMException("Aborted", "AbortError"));
    });
  });

async function* answer(req: RichAskRequest, signal: AbortSignal) {
  const t = req.text.trim();
  const out =
    req.action === "shorten"
      ? t.split(/[.;,]/)[0].trim() + "."
      : req.action === "translate"
        ? `[${req.language}] ${t}`
        : req.action === "tone"
          ? `${req.tone === "Formal" ? "Please note:" : "Quick note:"} ${t.charAt(0).toLowerCase()}${t.slice(1)}`
          : t.replace(/\bthis quarter\b/, "over the last three months").replace(/\bpick it up\b/, "learn it");
  for (const w of out.split(/(?<=\s)/)) {
    await sleep(40, signal);
    yield w;
  }
}

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const OFF = "px-2.5 shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)] hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)]";

export default function Example() {
  const [md, setMd] = useState(DOC);
  const [details, setDetails] = useState<RichDetails | null>(null);
  const [out, setOut] = useState("markdown");
  const [narrow, setNarrow] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [fail, setFail] = useState(false);
  const autosave = useRichAutosave(md, async (_v, signal) => {
    await sleep(600, signal);
    if (fail) throw new Error("The server did not answer in 10s");
  });

  const shown = !details ? "" : out === "markdown" ? details.markdown : out === "html" ? details.html : JSON.stringify(details.json, null, 2);
  return (
    <>
      <div className={cn("mx-auto flex w-full flex-col gap-3", narrow ? "max-w-[460px]" : "max-w-[720px]")}>
        <RichEditor
          defaultValue={DOC}
          readOnly={readOnly}
          maxHeight="34rem"
          footerStart={<SaveState size="sm" {...autosave.props} />}
          onChange={(v, d) => {
            setMd(v as string);
            setDetails(d);
          }}
          mentions={{ search: (q) => PEOPLE.filter((p) => p.label.toLowerCase().includes(q.toLowerCase())) }}
          refs={{ search: (q) => DOCS.filter((d) => d.label.toLowerCase().includes(q.toLowerCase())) }}
          onAsk={(req, signal) => answer(req, signal)}
          onOpenLink={(url) => (url.startsWith("/") ? undefined : false)}
        />
        <SegmentedControl
          aria-label="Output"
          role="tablist"
          size="sm"
          value={out}
          onValueChange={setOut}
          className="w-full [&>*]:flex-1"
          options={[
            { value: "markdown", label: "Markdown" },
            { value: "html", label: "HTML" },
            { value: "json", label: "JSON" },
          ]}
        />
        <pre tabIndex={0} aria-label={`${out} output`} className="max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-muted/60 px-3.5 py-3 font-mono text-[12px] leading-relaxed text-muted-foreground">
          {shown || "Edit the document to see its output."}
        </pre>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Width">
            <SegmentedControl
              aria-label="Width"
              size="sm"
              value={narrow ? "narrow" : "full"}
              onValueChange={(v) => setNarrow(v === "narrow")}
              options={[
                { value: "full", label: "Full" },
                { value: "narrow", label: "Narrow" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant={readOnly ? "secondary" : "ghost"} size="sm" aria-pressed={readOnly} icon={readOnly ? <Check /> : undefined} className={readOnly ? PRESSED : OFF} onClick={() => setReadOnly((v) => !v)}>
            Read only
          </Button>
          <Button variant={fail ? "secondary" : "ghost"} size="sm" aria-pressed={fail} icon={fail ? <Check /> : undefined} className={fail ? PRESSED : OFF} onClick={() => setFail((v) => !v)}>
            Saves fail
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
