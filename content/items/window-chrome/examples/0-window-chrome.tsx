"use client";

import { useState } from "react";
import { WindowChrome, type WindowControls } from "@/components/ui/some-uiux/window-chrome/window-chrome";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Window Chrome";
export const flush = true;

const SAVED = `## Churn drivers, Q3

Accounts that never connected a data source churned at 3.4× the rate of those that did.

- 41% of cancellations named setup time
- Median time to first report: 2 days 6 hours
- Teams with 3+ seats churned 62% less

Next: a guided import on day one.`;

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const DocIcon = () => (
  <svg {...svg}>
    <path d="M4 2.75h5l3 3v7.5H4z" />
    <path d="M9 2.75v3h3" />
  </svg>
);
const CopyIcon = () => (
  <svg {...svg}>
    <rect x="5.25" y="5.25" width="7.5" height="7.5" rx="1.5" />
    <path d="M10.75 5.25V4.5a1.25 1.25 0 0 0-1.25-1.25h-5A1.25 1.25 0 0 0 3.25 4.5v5a1.25 1.25 0 0 0 1.25 1.25h.75" />
  </svg>
);

/** A tiny renderer for the three Markdown forms the demo uses: a heading, list items and paragraphs. */
function Preview({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="grid min-w-0 gap-3 p-4 text-[13.5px] leading-relaxed [overflow-wrap:anywhere]">
      {blocks.map((b, i) =>
        b.startsWith("## ") ? (
          <h3 key={i} className="text-[15px] font-semibold tracking-tight">
            {b.slice(3)}
          </h3>
        ) : b.split("\n").every((l) => l.startsWith("- ")) ? (
          <ul key={i} className="grid list-disc gap-1 pl-5 marker:text-muted-foreground">
            {b.split("\n").map((l, j) => (
              <li key={j}>{l.slice(2)}</li>
            ))}
          </ul>
        ) : (
          <p key={i} className="text-muted-foreground">
            {b}
          </p>
        ),
      )}
    </div>
  );
}

export default function WindowChromeExample() {
  const [controls, setControls] = useState<WindowControls>("dots");
  const [tinted, setTinted] = useState(true);
  const [text, setText] = useState(SAVED);
  const [saved, setSaved] = useState(SAVED);
  const [open, setOpen] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const [status, setStatus] = useState("");
  const dirty = text !== saved;
  const words = text.trim().split(/\s+/).filter(Boolean).length;

  const copy = () => {
    void navigator.clipboard
      ?.writeText(text)
      .then(() => setStatus("Copied to the clipboard"))
      .catch(() => setStatus("Copy is blocked here"));
  };

  return (
    <div className="flex min-h-[460px] flex-col items-center justify-center gap-3 px-4 py-8 sm:px-8">
      {open ? (
        <WindowChrome
          title="churn-drivers.md"
          icon={<DocIcon />}
          controls={controls}
          tinted={tinted}
          dirty={dirty}
          onClose={() => (dirty ? setConfirm(true) : setOpen(false))}
          tabs={[
            { value: "preview", label: "Preview" },
            { value: "source", label: "Source" },
          ]}
          toolbar={<Button variant="ghost" size="xs" aria-label="Copy Markdown" icon={<CopyIcon />} onClick={copy} />}
          footer={
            <>
              <span className="tabular-nums">Markdown · {words} words</span>
              <span className="ml-auto flex items-center gap-2">
                {dirty ? (
                  <>
                    <span>Unsaved</span>
                    <Button size="xs" variant="secondary" onClick={() => setSaved(text)} className="h-6">
                      Save
                    </Button>
                  </>
                ) : (
                  <span>Saved 14:32</span>
                )}
              </span>
            </>
          }
          className="h-[380px] max-w-xl"
        >
          {(tab) =>
            tab === "preview" ? (
              <Preview text={text} />
            ) : (
              <textarea
                aria-label="Markdown source"
                value={text}
                onChange={(e) => setText(e.target.value)}
                spellCheck={false}
                className="block size-full min-h-56 resize-none bg-transparent p-4 font-mono text-[12.5px] leading-relaxed text-foreground outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              />
            )
          }
        </WindowChrome>
      ) : (
        <div className="flex h-[380px] w-full max-w-xl flex-col items-center justify-center gap-3 rounded-xl border border-dashed text-[13px] text-muted-foreground">
          <span>churn-drivers.md is closed.</span>
          <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
            Reopen
          </Button>
        </div>
      )}
      <p role="status" className="min-h-4 text-[12px] text-muted-foreground">
        {status}
      </p>

      <Dialog
        open={confirm}
        onOpenChange={setConfirm}
        size="sm"
        title="Close without saving?"
        description="Your edits to churn-drivers.md are not saved yet."
        footer={
          <>
            <Button variant="secondary" data-autofocus onClick={() => setConfirm(false)}>
              Keep editing
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setConfirm(false);
                setText(saved);
                setOpen(false);
              }}
            >
              Discard and close
            </Button>
          </>
        }
      />

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Controls">
            <SegmentedControl
              aria-label="Controls"
              size="sm"
              value={controls}
              onValueChange={(v) => setControls(v as WindowControls)}
              options={[
                { value: "dots", label: "Dots" },
                { value: "icons", label: "Icons" },
                { value: "none", label: "None" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Tinted">
            <Switch aria-label="Tinted" checked={tinted} onCheckedChange={setTinted} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
