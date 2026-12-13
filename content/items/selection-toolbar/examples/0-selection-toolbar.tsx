"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SelectionToolbar, SelectionToolbarButton, SelectionToolbarSeparator } from "@/components/ui/some-uiux/selection-toolbar/selection-toolbar";
import { writeClipboard } from "@/lib/some-uiux/utils";

export const title = "Selection Toolbar";

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Sparkle = () => (
  <svg {...svg}>
    <path d="M8 2.5v2M8 11.5v2M2.5 8h2M11.5 8h2M4.4 4.4l1.2 1.2M10.4 10.4l1.2 1.2M4.4 11.6l1.2-1.2M10.4 5.6l1.2-1.2" />
  </svg>
);
const QuoteGlyph = () => (
  <svg {...svg}>
    <path d="M3 9.5c0-2.5 1-4.2 3-5M3 9.5h2.75v3H3zM9 9.5c0-2.5 1-4.2 3-5M9 9.5h2.75v3H9z" />
  </svg>
);
const CopyGlyph = () => (
  <svg {...svg} strokeWidth={1.4}>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.8" />
    <path d="M10.5 3.5v-.3A1.7 1.7 0 0 0 8.8 1.5H4.2A1.7 1.7 0 0 0 2.5 3.2v4.6a1.7 1.7 0 0 0 1.7 1.7h.3" />
  </svg>
);
const Send = () => (
  <svg {...svg}>
    <path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" />
  </svg>
);

type Request = { id: number; action: string; text: string; answer?: string };

const excerpt = (t: string) => (t.length > 90 ? `${t.slice(0, 88).trimEnd()}…` : t);

/** Canned answers, so the demo works offline. */
function answer(action: string, text: string): string {
  const words = text.split(/\s+/).length;
  if (action === "Explain") return `This passage (${words} words) says the new limits apply per workspace, not per key: every key in a workspace draws from one shared budget, and a run that would cross it is queued instead of failing.`;
  if (action === "Shorten") return "Budgets are now shared per workspace; runs over the limit wait in a queue instead of failing.";
  if (action === "Quote") return `Quoted in the chat: “${excerpt(text)}”`;
  return `On “${excerpt(text)}”: yes. Spend counts against the workspace budget from the moment a run starts, so a long run reserves its estimate up front and gives back what it does not use.`;
}

export default function SelectionToolbarExample() {
  const article = useRef<HTMLDivElement>(null);
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState("");
  const [requests, setRequests] = useState<Request[]>([]);
  const [copied, setCopied] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    const pending = requests.find((r) => !r.answer);
    if (!pending) return;
    const t = setTimeout(() => setRequests((rs) => rs.map((r) => (r.id === pending.id ? { ...r, answer: answer(r.action, r.text) } : r))), 700);
    return () => clearTimeout(t);
  }, [requests]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  const run = (action: string, text: string) => setRequests((rs) => [{ id: ++seq.current, action, text }, ...rs].slice(0, 3));

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_16rem]">
      <article ref={article} className="rounded-xl border bg-card px-5 py-4 text-[14px] leading-6">
        <h3 className="text-[15px] font-semibold tracking-tight">Shared budgets for workspaces</h3>
        <p className="mt-2 text-muted-foreground">
          Starting today, spend limits apply to the whole workspace instead of each API key. Every key in a workspace draws from one budget, so a busy integration can no longer starve the
          others by accident.
        </p>
        <p className="mt-2 text-muted-foreground">
          When a run would cross the limit, it waits in a queue rather than failing. Queued runs start in the order they arrived as soon as the budget resets or an owner raises it. A run
          reserves its estimated cost when it starts and returns whatever it does not use.
        </p>
        <p className="mt-3 text-[12.5px] text-muted-foreground">Select any words above to ask about them.</p>
      </article>

      <section aria-label="Assistant" className="grid content-start gap-2 rounded-xl border bg-card p-3 text-[13px]">
        <h3 className="text-[12.5px] font-medium text-muted-foreground">Assistant</h3>
        <div role="log" aria-live="polite" className="grid gap-2">
          {requests.length === 0 && <p className="text-muted-foreground">Answers to your selections show here.</p>}
          {requests.map((r) => (
            <div key={r.id} className="grid gap-1 rounded-lg bg-muted/50 p-2.5">
              <p className="text-[12px] text-muted-foreground">
                <span className="font-medium text-foreground">{r.action}</span> · “{excerpt(r.text)}”
              </p>
              <p className={r.answer ? "leading-5" : "text-muted-foreground"}>{r.answer ?? "Thinking…"}</p>
            </div>
          ))}
        </div>
        <p role="status" className="sr-only">
          {copied ? "Copied to the clipboard" : ""}
        </p>
      </section>

      <SelectionToolbar
        container={article}
        label="Text actions"
        onOpenChange={(open) => {
          if (!open) {
            setAsking(false);
            setQuestion("");
          }
        }}
      >
        {({ text, close }) =>
          asking ? (
            <form
              className="flex items-center gap-1 pl-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!question.trim()) return;
                run(`Ask: ${question.trim()}`, text);
                close(false);
              }}
            >
              <span className="grid text-muted-foreground [&_svg]:size-4">
                <Sparkle />
              </span>
              <input
                autoFocus
                aria-label="Ask about the selection"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about this…"
                className="h-7 w-[min(15rem,60vw)] bg-transparent px-1.5 text-[13px] outline-none placeholder:text-muted-foreground"
              />
              <Button type="submit" size="sm" aria-label="Ask" icon={<Send />} disabled={!question.trim()} />
            </form>
          ) : (
            <>
              <SelectionToolbarButton
                icon={<Sparkle />}
                label="Ask AI"
                onSelect={() => {
                  setAsking(true);
                  return true;
                }}
              />
              <SelectionToolbarSeparator />
              <SelectionToolbarButton label="Explain" onSelect={(t) => run("Explain", t)} />
              <SelectionToolbarButton label="Shorten" onSelect={(t) => run("Shorten", t)} />
              <SelectionToolbarSeparator />
              <SelectionToolbarButton icon={<QuoteGlyph />} label="Quote in chat" showLabel={false} onSelect={(t) => run("Quote", t)} />
              <SelectionToolbarButton
                icon={<CopyGlyph />}
                label="Copy"
                showLabel={false}
                onSelect={(t) => {
                  void writeClipboard(t).then(() => setCopied(true));
                }}
              />
            </>
          )
        }
      </SelectionToolbar>
    </div>
  );
}
