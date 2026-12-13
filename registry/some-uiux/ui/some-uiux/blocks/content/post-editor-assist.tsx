"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { collect, replaceFirst, type RespondFn, type WritingAction, type WritingSuggestion } from "./post-editor-utils";

type Phase =
  | { phase: "idle" }
  | { phase: "working"; label: string }
  | { phase: "result"; label: string; action?: WritingAction; selection: string; text: string }
  | { phase: "applied"; before: string; after: string }
  | { phase: "error"; message: string; retry: () => void };

export interface PostAssistProps {
  assist: RespondFn;
  suggestions: WritingSuggestion[];
  aiName: string;
  /** The text selected in the editor ("" for none). */
  selection: string;
  body: string;
  onBodyChange: (md: string) => void;
}

const needsSelection = (a?: WritingAction) => a === "rewrite" || a === "shorten";

/** The assistant tab: Rewrite, Shorten and Continue on the selected text, a diff before anything changes, Accept to put it in and Undo to take it out. */
export function PostAssist({ assist, suggestions, aiName, selection, body, onBodyChange }: PostAssistProps) {
  const [state, setState] = useState<Phase>({ phase: "idle" });
  const [message, setMessage] = useState("");
  const ctl = useRef<AbortController | null>(null);
  const bodyRef = useRef(body);
  bodyRef.current = body;
  useEffect(() => () => ctl.current?.abort(), []);

  const run = async (label: string, prompt: string, action?: WritingAction) => {
    ctl.current?.abort();
    const c = (ctl.current = new AbortController());
    const sel = needsSelection(action) ? selection : selection;
    setState({ phase: "working", label });
    try {
      const text = await collect(assist(prompt, { selection: sel, action, signal: c.signal }));
      if (c.signal.aborted) return;
      setState({ phase: "result", label, action, selection: sel, text: text.trim() });
    } catch (e) {
      if (c.signal.aborted) return;
      setState({ phase: "error", message: e instanceof Error && e.message ? e.message : "The assistant did not answer.", retry: () => run(label, prompt, action) });
    }
  };

  const accept = (s: Extract<Phase, { phase: "result" }>) => {
    const before = bodyRef.current;
    const after = s.selection && needsSelection(s.action) ? replaceFirst(before, s.selection, s.text) : `${before.trimEnd()}${before.trim() ? "\n\n" : ""}${s.text}`;
    onBodyChange(after);
    setState({ phase: "applied", before, after });
  };

  const busy = state.phase === "working";
  return (
    <section aria-label={aiName} className="flex w-full max-w-[26rem] flex-col overflow-hidden rounded-2xl border bg-card shadow-[0_8px_30px_-12px_rgb(0_0_0/0.18)]">
      <header className="flex items-center gap-3 bg-gradient-to-br from-muted to-transparent px-4 py-3">
        <span aria-hidden className="relative grid size-11 flex-none place-items-center rounded-full bg-gradient-to-b from-card to-muted shadow-[0_1px_3px_rgb(0_0_0/0.2)]">
          <span className="flex h-5 w-8 items-center justify-center gap-1.5 rounded-full bg-neutral-800">
            <span className="size-1.5 rounded-full bg-white" />
            <span className="size-1.5 rounded-full bg-white" />
          </span>
        </span>
        <span className="flex flex-col">
          <span className="text-[15px] font-semibold tracking-tight">{aiName}</span>
          <span className="text-[12.5px] text-muted-foreground">Writes with you in this post</span>
        </span>
      </header>
      <div className="flex flex-col gap-3 px-4 pb-3">
        <p className="max-w-[18rem] rounded-2xl bg-muted/70 px-3.5 py-2.5 text-[14px] leading-snug">
          Hi, I’m {aiName}. Select some text and I’ll tighten it, fix the tone or translate it. Or tell me what to write.
        </p>
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => {
            const off = busy || (needsSelection(s.action) && !selection);
            return (
              <Button key={s.id} size="sm" variant="secondary" className="rounded-full" disabled={off} onClick={() => run(s.label, s.prompt ?? s.label, s.action)}>
                {s.label}
              </Button>
            );
          })}
        </div>

        {state.phase === "working" && (
          <p role="status" className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
            <svg viewBox="0 0 16 16" aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none">
              <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
              <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            {state.label}…
          </p>
        )}
        {state.phase === "error" && (
          <div role="alert" className="flex flex-col gap-2 rounded-lg bg-muted/60 p-3 text-[13px]">
            <p className="text-red-700 dark:text-red-300">{state.message}</p>
            <div>
              <Button size="xs" variant="secondary" onClick={state.retry}>
                Retry
              </Button>
            </div>
          </div>
        )}
        {state.phase === "result" && (
          <div className="flex animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)_both] flex-col gap-2 rounded-lg border bg-background p-3 text-[13px] motion-reduce:animate-none">
            {state.selection && needsSelection(state.action) && <p className="leading-relaxed text-red-700/85 line-through decoration-red-500/45 dark:text-red-300">{state.selection}</p>}
            <p className="leading-relaxed text-emerald-800 shadow-[inset_0_-1.5px_0_rgb(16_185_129/0.4)] dark:text-emerald-300">{state.text}</p>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => accept(state)}>
                Accept
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setState({ phase: "idle" })}>
                Discard
              </Button>
            </div>
          </div>
        )}
        {state.phase === "applied" && (
          <p role="status" className="flex items-center gap-3 rounded-lg bg-muted/60 px-3 py-2 text-[13px]">
            <span className="text-muted-foreground">Added to your post.</span>
            <button
              type="button"
              onClick={() => {
                onBodyChange(state.before);
                setState({ phase: "idle" });
              }}
              className="text-[12.5px] font-medium underline underline-offset-2"
            >
              Undo
            </button>
          </p>
        )}

        <p className={cn("text-[12px] text-muted-foreground", selection && "text-foreground/80")}>{selection ? `Selected: “${selection.length > 60 ? `${selection.slice(0, 60)}…` : selection}”` : "Nothing selected. Highlight text in your draft to rewrite it."}</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const m = message.trim();
            if (!m || busy) return;
            setMessage("");
            run(m, m);
          }}
        >
          <Input
            aria-label={`Message ${aiName}`}
            placeholder="Ask, or select text and pick an action"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="rounded-xl"
            trailing={
              <button type="submit" aria-label="Send" disabled={!message.trim() || busy} className="grid size-7 place-items-center rounded-lg text-muted-foreground shadow-[0_0_0_1px_var(--border)] disabled:opacity-60">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3.5">
                  <path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" />
                </svg>
              </button>
            }
          />
        </form>
      </div>
    </section>
  );
}
