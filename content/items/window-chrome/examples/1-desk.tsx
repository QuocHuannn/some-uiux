"use client";

import { useState } from "react";
import { WindowChrome, WindowDesk } from "@/components/ui/some-uiux/window-chrome/window-chrome";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Desk";
export const flush = true;

const LOG = [
  { t: "09:14:02", step: "plan", text: "Split the ticket into 3 steps" },
  { t: "09:14:05", step: "tool", text: "search_docs(\"refund window\") · 4 hits" },
  { t: "09:14:09", step: "tool", text: "read_order(#48213) · 1.2 kB" },
  { t: "09:14:12", step: "model", text: "Drafted reply · 412 tokens out" },
  { t: "09:14:13", step: "check", text: "Policy check passed" },
  { t: "09:14:14", step: "done", text: "Sent for review · $0.018" },
];

const EVAL = [
  { label: "Pass rate", value: "92.4%" },
  { label: "Cases", value: "250" },
  { label: "p95 latency", value: "3.8 s" },
  { label: "Cost", value: "$4.12" },
];

const WINDOWS = ["log", "eval", "notes"] as const;

export default function DeskExample() {
  const [open, setOpen] = useState<string[]>([...WINDOWS]);
  const [notes, setNotes] = useState("Ask the refunds team whether 30 days applies to annual plans.");
  const close = (id: string) => setOpen((o) => o.filter((x) => x !== id));

  return (
    <div className="grid gap-3 p-4 sm:p-6">
      <WindowDesk aria-label="Run workspace" className="h-[420px]">
        {open.includes("log") && (
          <WindowChrome title="Run log · triage-agent" onClose={() => close("log")} defaultPosition={{ x: 16, y: 16 }} defaultSize={{ width: 360, height: 228 }} footer={<span className="tabular-nums">6 steps · 12.1 s</span>}>
            <ol className="grid gap-1 p-3 font-mono text-[12px]">
              {LOG.map((l) => (
                <li key={l.t} className="grid grid-cols-[auto_auto_minmax(0,1fr)] items-baseline gap-2">
                  <span className="text-muted-foreground tabular-nums">{l.t}</span>
                  <span className="w-11 text-muted-foreground">{l.step}</span>
                  <span className="truncate">{l.text}</span>
                </li>
              ))}
            </ol>
          </WindowChrome>
        )}
        {open.includes("eval") && (
          <WindowChrome title="Eval · refunds-v3" onClose={() => close("eval")} defaultPosition={{ x: 300, y: 180 }} defaultSize={{ width: 300, height: 172 }}>
            <dl className="grid grid-cols-2 gap-px bg-border">
              {EVAL.map((m) => (
                <div key={m.label} className="bg-card px-3 py-2.5">
                  <dt className="text-[12px] text-muted-foreground">{m.label}</dt>
                  <dd className="text-[17px] font-semibold tracking-tight tabular-nums">{m.value}</dd>
                </div>
              ))}
            </dl>
          </WindowChrome>
        )}
        {open.includes("notes") && (
          <WindowChrome title="Notes" onClose={() => close("notes")} defaultPosition={{ x: 660, y: 48 }} defaultSize={{ width: 260, height: 200 }}>
            <textarea
              aria-label="Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="block size-full resize-none bg-transparent p-3 text-[13px] leading-relaxed outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
            />
          </WindowChrome>
        )}
        {open.length === 0 && <p className="absolute inset-0 grid place-items-center text-[13px] text-muted-foreground">All windows are closed.</p>}
      </WindowDesk>
      <div className="flex flex-wrap items-center gap-3 text-[12px] text-muted-foreground">
        <Button size="xs" variant="secondary" disabled={open.length === WINDOWS.length} onClick={() => setOpen([...WINDOWS])}>
          Reopen all
        </Button>
        <span>Drag a title bar, resize from the corner, double-click to maximize. Keyboard: focus a title, then the arrow keys.</span>
      </div>
    </div>
  );
}
