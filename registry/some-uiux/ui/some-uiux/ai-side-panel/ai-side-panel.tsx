"use client";
/**
 * AI Side Panel: an assistant docked next to a document that can read it and change it. Answers stream into the
 * panel; when an answer would change the page it brings a diff to approve or throw away. Approving washes the changed block
 * with a soft tint while the new text fades in, and an Undo pill waits above the message box. Selecting text on the
 * page offers to send it over as context. The dock slides shut beside the page, and narrow containers get a sheet.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { ArrowUp, Check, CircleAlert, FileText, MessageSquareQuote, PanelRightClose, RotateCcw, Square, Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import {
  blockLabel,
  createScriptedResponder,
  SAMPLE_PAGE,
  SAMPLE_SUGGESTIONS,
  wordDiff,
  type AppliedChange,
  type PageBlock,
  type PanelChange,
  type PanelPage,
  type PanelReply,
  type PanelRequest,
  type PanelSelection,
} from "./ai-side-panel-data";

export { createScriptedResponder, wordDiff } from "./ai-side-panel-data";
export type { AppliedChange, PageBlock, PanelChange, PanelPage, PanelReply, PanelRequest, PanelSelection } from "./ai-side-panel-data";

export interface AiSidePanelProps {
  /** The document shown on the left. Edits land in a local copy; handing in a new object starts over. */
  page?: PanelPage;
  /** Answers a prompt; throw to show the error with Retry. Without it the sample is scripted, and your own page shows without the panel. */
  respond?: (request: PanelRequest) => PanelReply | Promise<PanelReply>;
  onApply?: (change: AppliedChange, page: PanelPage) => void;
  onUndo?: (change: AppliedChange, page: PanelPage) => void;
  defaultOpen?: boolean;
  /** Chips in the empty thread; the unused ones follow each answer. */
  suggestions?: string[];
  assistant?: { name?: string; model?: string; mark?: ReactNode };
  className?: string;
  style?: CSSProperties;
}

type CardState = "pending" | "applied" | "discarded" | "undone" | "stale";
interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  /** Assistant: chunks revealed so far (each fades in once). */
  chunks?: string[];
  status?: "thinking" | "streaming" | "done" | "stopped" | "error";
  error?: string;
  change?: PanelChange & { before: PageBlock };
  card?: CardState;
  selection?: PanelSelection;
}

/** Narrower than this the panel turns into a bottom sheet. */
const SHEET_BELOW = 640;
const DOCK = 360;

function Spark() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 1.5l1.6 4.9 4.9 1.6-4.9 1.6L8 14.5l-1.6-4.9L1.5 8l4.9-1.6z" />
    </svg>
  );
}

async function* asDeltas(text: string | AsyncIterable<string>): AsyncGenerator<string> {
  if (typeof text === "string") yield text;
  else for await (const d of text) yield d;
}

const NO_PAGE: PanelPage = { title: "", blocks: [] };

export function AiSidePanel(props: AiSidePanelProps) {
  // The sample page and its script play when no data is given. Your own page has the panel once `respond` can answer.
  const data = orSample(props, { page: SAMPLE_PAGE, suggestions: SAMPLE_SUGGESTIONS, assistant: undefined });
  return <AiSidePanelView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function AiSidePanelView({ data, sample }: { data: AiSidePanelProps; sample: boolean }) {
  const { page: pageProp = NO_PAGE, respond, onApply, onUndo, defaultOpen = true, suggestions = NONE, assistant, className, style } = data;
  const name = assistant?.name ?? "Assistant";
  const model = assistant?.model ?? (sample ? "Lumen 4" : undefined);
  const mark = assistant?.mark ?? <Spark />;

  const [page, setPage] = useState(pageProp);
  const [pageSource, setPageSource] = useState(pageProp);
  if (pageSource !== pageProp) {
    setPageSource(pageProp);
    setPage(pageProp);
  }
  const canAsk = sample || !!respond;
  const [shown, setOpen] = useState(defaultOpen);
  const open = shown && canAsk;
  const [narrow, setNarrow] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [selection, setSelection] = useState<PanelSelection | null>(null);
  const [ask, setAsk] = useState<{ sel: PanelSelection; x: number; y: number } | null>(null);
  const [undo, setUndo] = useState<{ messageId: string; change: AppliedChange } | null>(null);
  const [sweep, setSweep] = useState<{ blockId: string; n: number } | null>(null);
  const [status, setStatus] = useState("");

  const id = useId();
  const panelId = `${id}-panel`;
  const root = useRef<HTMLDivElement>(null);
  const pageCol = useRef<HTMLDivElement>(null);
  const thread = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const reopen = useRef<HTMLButtonElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const abort = useRef<AbortController | null>(null);
  const raf = useRef(0);
  const seq = useRef(0);
  const follow = useRef(true);
  const scripted = useMemo(() => createScriptedResponder(), []);
  const latest = useRef({ respond, onApply, onUndo, page, scripted });
  useLayoutEffect(() => {
    latest.current = { respond, onApply, onUndo, page, scripted };
  });

  // Container width decides dock or sheet.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setNarrow(el.getBoundingClientRect().width < SHEET_BELOW);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(
    () => () => {
      abort.current?.abort();
      cancelAnimationFrame(raf.current);
    },
    [],
  );

  const patch = useCallback((mid: string, fn: (m: Message) => Message) => setMessages((ms) => ms.map((m) => (m.id === mid ? fn(m) : m))), []);
  const running = messages.some((m) => m.status === "thinking" || m.status === "streaming");

  // Keep the thread on the newest message unless the reader scrolled up.
  useLayoutEffect(() => {
    const t = thread.current;
    if (t && follow.current) t.scrollTop = t.scrollHeight;
  }, [messages]);

  const send = useCallback(
    async (prompt: string, sel: PanelSelection | null) => {
      const text = prompt.trim();
      if (!text) return;
      abort.current?.abort();
      cancelAnimationFrame(raf.current);
      const ctrl = new AbortController();
      abort.current = ctrl;
      const stamp = `${++seq.current}`;
      const uid = `${id}-u${stamp}`;
      const aid = `${id}-a${stamp}`;
      setMessages((ms) => [...ms, { id: uid, role: "user", text, selection: sel ?? undefined }, { id: aid, role: "assistant", text: "", chunks: [], status: "thinking" }]);
      follow.current = true;
      // Suggestion chips and Retry go away while the answer runs: keep focus in the message box.
      requestAnimationFrame(() => composer.current?.focus({ preventScroll: true }));
      setStatus(`${name} is reading the page.`);
      try {
        const { respond: r, scripted: s, page: current } = latest.current;
        const reply = await (r ?? s)({ prompt: text, page: current, selection: sel ?? undefined, signal: ctrl.signal });
        if (ctrl.signal.aborted) return;
        const before = reply.change ? current.blocks.find((b) => b.id === reply.change!.blockId) : undefined;
        const change = reply.change && before ? { ...reply.change, before } : undefined;
        patch(aid, (m) => ({ ...m, status: "streaming", change }));
        // Reveal on a frame clock in small word groups, quicker while a burst is waiting.
        let buffer = "";
        let shown = "";
        let ended = false;
        const reduced = prefersReducedMotion();
        let last = 0;
        let acc = 0;
        let k = 0;
        const drained = new Promise<void>((resolve) => {
          const frame = (t: number) => {
            acc += last ? Math.min(64, t - last) : 34;
            last = t;
            if (acc >= 34 || reduced) {
              acc = 0;
              const words = buffer.match(/\S+\s*/g) ?? [];
              if (words.length) {
                const n = reduced ? words.length : Math.min(words.length, 3 + (k++ % 6) + Math.floor(words.length / 40));
                const chunk = words.slice(0, n).join("");
                buffer = buffer.slice(chunk.length);
                shown += chunk;
                patch(aid, (m) => ({ ...m, text: shown, chunks: [...(m.chunks ?? []), chunk] }));
              }
            }
            if (ended && !buffer) return resolve();
            raf.current = requestAnimationFrame(frame);
          };
          raf.current = requestAnimationFrame(frame);
        });
        for await (const d of asDeltas(reply.text)) {
          if (ctrl.signal.aborted) return;
          buffer += d;
        }
        ended = true;
        await drained;
        if (ctrl.signal.aborted) return;
        patch(aid, (m) => ({ ...m, status: "done", card: change ? "pending" : undefined }));
        setStatus(change ? `Answer ready. It suggests a change to ${blockLabel(change.before)}.` : "Answer ready.");
      } catch (e) {
        if (ctrl.signal.aborted) return;
        cancelAnimationFrame(raf.current);
        patch(aid, (m) => ({ ...m, status: "error", error: e instanceof Error && e.message ? e.message : `${name} did not respond.` }));
        setStatus(`${name} did not respond.`);
      }
    },
    [id, name, patch],
  );

  const stop = () => {
    abort.current?.abort();
    cancelAnimationFrame(raf.current);
    setMessages((ms) => ms.map((m) => (m.status === "thinking" || m.status === "streaming" ? { ...m, status: "stopped", change: undefined } : m)));
    setStatus("Stopped.");
    requestAnimationFrame(() => composer.current?.focus({ preventScroll: true }));
  };

  const submit = () => {
    if (running || !draft.trim()) return;
    void send(draft, selection);
    setDraft("");
    setSelection(null);
  };

  const apply = (m: Message) => {
    if (!m.change) return;
    const { before, ...change } = m.change;
    const next = { ...page, blocks: page.blocks.map((b) => (b.id === change.blockId ? change.after : b)) };
    setPage(next);
    // Other pending edits to the same block were diffed against the old text: they are out of date now.
    setMessages((ms) => ms.map((x) => (x.id === m.id ? { ...x, card: "applied" } : x.card === "pending" && x.change?.blockId === change.blockId ? { ...x, card: "stale" } : x)));
    const applied = { ...change, before };
    setUndo({ messageId: m.id, change: applied });
    setSweep((s) => ({ blockId: change.blockId, n: (s?.n ?? 0) + 1 }));
    latest.current.onApply?.(applied, next);
    setStatus(`Applied to ${blockLabel(before)}. Undo is available.`);
    requestAnimationFrame(() => undoRef.current?.focus({ preventScroll: true }));
  };
  const revert = () => {
    if (!undo) return;
    const { change, messageId } = undo;
    const next = { ...page, blocks: page.blocks.map((b) => (b.id === change.blockId ? change.before : b)) };
    setPage(next);
    patch(messageId, (x) => ({ ...x, card: "undone" }));
    setUndo(null);
    setSweep((s) => ({ blockId: change.blockId, n: (s?.n ?? 0) + 1 }));
    latest.current.onUndo?.(change, next);
    setStatus(`Undone. ${blockLabel(change.before)} is back to how it was.`);
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-su-apply="${CSS.escape(messageId)}"]`)?.focus({ preventScroll: true }));
  };
  const discard = (m: Message) => {
    patch(m.id, (x) => ({ ...x, card: "discarded" }));
    setStatus("Discarded. The page is unchanged.");
    requestAnimationFrame(() => composer.current?.focus({ preventScroll: true }));
  };

  const close = () => {
    setOpen(false);
    setAsk(null);
    requestAnimationFrame(() => reopen.current?.focus({ preventScroll: true }));
  };
  const show = (focusComposer = false) => {
    setOpen(true);
    if (focusComposer) requestAnimationFrame(() => requestAnimationFrame(() => composer.current?.focus({ preventScroll: true })));
  };

  // A selection inside one block offers "Ask about this".
  const readSelection = useCallback(() => {
    const col = pageCol.current;
    const sel = typeof window !== "undefined" ? window.getSelection() : null;
    if (!canAsk || !col || !sel || sel.isCollapsed || !sel.rangeCount) return setAsk(null);
    const range = sel.getRangeAt(0);
    const blockOf = (n: Node | null) => (n instanceof Element ? n : n?.parentElement)?.closest<HTMLElement>("[data-su-block]");
    const a = blockOf(range.startContainer);
    const b = blockOf(range.endContainer);
    const text = sel.toString().trim();
    if (!a || a !== b || !col.contains(a) || !text) return setAsk(null);
    const blockId = a.dataset.suBlock!;
    const block = latest.current.page.blocks.find((x) => x.id === blockId);
    const r = range.getBoundingClientRect();
    const c = col.getBoundingClientRect();
    setAsk({ sel: { blockId, label: blockLabel(block), text }, x: Math.min(Math.max(8, r.left - c.left + r.width / 2 - 70), c.width - 150), y: r.bottom - c.top + col.scrollTop + 6 });
  }, [canAsk]);
  useEffect(() => {
    const onChange = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) setAsk(null);
    };
    document.addEventListener("selectionchange", onChange);
    return () => document.removeEventListener("selectionchange", onChange);
  }, []);
  const takeSelection = () => {
    if (!ask) return;
    setSelection(ask.sel);
    setAsk(null);
    window.getSelection()?.removeAllRanges();
    setStatus(`Added the selection from ${ask.sel.label ?? "the page"} as context.`);
    show(true);
    requestAnimationFrame(() => composer.current?.focus({ preventScroll: true }));
  };

  const onPanelKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "Escape" && !e.defaultPrevented) {
      e.preventDefault();
      close();
    }
  };
  const onComposerKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  const used = new Set(messages.filter((m) => m.role === "user").map((m) => m.text));
  const freeSuggestions = suggestions.filter((s) => !used.has(s));
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const showSuggestions = !running && freeSuggestions.length > 0 && (!messages.length || lastAssistant?.status === "done");
  const sheet = narrow;
  const dockWidth = open && !sheet ? DOCK : 0;

  const panel = (
    <section
      id={panelId}
      aria-label={`${name} panel`}
      role="complementary"
      onKeyDown={onPanelKey}
      inert={!open || undefined}
      className={cn(
        "flex h-full flex-col bg-card",
        sheet
          ? cn("absolute inset-x-0 bottom-0 z-20 h-auto max-h-[82%] min-h-[60%] rounded-t-[16px] shadow-[0_-12px_32px_-12px_rgb(0_0_0/0.35),0_0_0_1px_var(--border)] transition-[translate] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", open ? "translate-y-0" : "translate-y-[110%]")
          : cn("w-[360px] border-l border-border transition-[translate,opacity] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", open ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0"),
      )}
    >
      <header className="flex items-center gap-2.5 border-b border-border px-4 py-3">
        <span aria-hidden="true" className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary [&_svg]:size-3.5">
          {mark}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-semibold leading-5">{name}</span>
          {model && <span className="block truncate text-[11.5px] leading-4 text-muted-foreground">{model}</span>}
        </span>
        <Tooltip content="Close the panel">
          <button type="button" aria-label={`Close ${name}`} aria-expanded={open} aria-controls={panelId} onClick={close} className={cn("inline-flex size-8 items-center justify-center rounded-[8px] text-muted-foreground hover:bg-muted hover:text-foreground [&_svg]:size-4", focusRing)}>
            {sheet ? <X aria-hidden="true" /> : <PanelRightClose aria-hidden="true" />}
          </button>
        </Tooltip>
      </header>

      <div ref={thread} onScroll={(e) => (follow.current = e.currentTarget.scrollHeight - e.currentTarget.scrollTop - e.currentTarget.clientHeight < 40)} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        {!messages.length && (
          <div className="pb-3">
            {page.title && <p className="mb-1 text-[13.5px] font-medium">Working on &ldquo;{page.title}&rdquo;</p>}
            <p className="text-[12.5px] leading-5 text-muted-foreground">Ask a question about this document or request a change. Proposed changes arrive here as a diff for you to review first.</p>
          </div>
        )}
        <ol className="flex flex-col gap-4">
          {messages.map((m) => (
            <li key={m.id}>
              {m.role === "user" ? (
                <div className="ml-8 flex flex-col items-end gap-1">
                  {m.selection && (
                    <span className="inline-flex max-w-full items-center gap-1 truncate text-[11.5px] text-muted-foreground" title={m.selection.text}>
                      <MessageSquareQuote aria-hidden="true" className="size-3 shrink-0" />
                      <span className="truncate">{`From ${m.selection.label ?? "the page"}: \u201c${m.selection.text}\u201d`}</span>
                    </span>
                  )}
                  <p className="rounded-[14px] rounded-br-[4px] bg-muted px-3 py-2 text-[13.5px] leading-5">{m.text}</p>
                </div>
              ) : (
                <AssistantMessage
                  m={m}
                  name={name}
                  canUndo={undo?.messageId === m.id}
                  onApply={() => apply(m)}
                  onDiscard={() => discard(m)}
                  onRetry={() => {
                    const i = messages.indexOf(m);
                    const u = messages[i - 1];
                    setMessages((ms) => ms.filter((x) => x.id !== m.id && x.id !== u?.id));
                    if (u) void send(u.text, u.selection ?? null);
                  }}
                />
              )}
            </li>
          ))}
        </ol>
        {showSuggestions && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {freeSuggestions.map((s) => (
              <button key={s} type="button" onClick={() => void send(s, selection)} className={cn("rounded-full px-3 py-1.5 text-start text-[12.5px] leading-4 shadow-[0_0_0_1px_var(--border)] hover:bg-muted animate-[su-ai-side-panel-in_160ms_ease-out] motion-reduce:animate-none", focusRing)}>
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-border px-3 pb-3 pt-2">
        <div className="mb-2 flex min-h-7 flex-wrap items-center gap-1.5">
          <span className="inline-flex h-6 items-center gap-1 rounded-full bg-muted px-2 text-[11.5px] text-muted-foreground">
            <FileText aria-hidden="true" className="size-3" />
            Full page
          </span>
          {selection && (
            <span className="inline-flex h-6 min-w-0 max-w-[200px] items-center gap-1 rounded-full bg-primary/10 pl-2 pr-0.5 text-[11.5px] text-foreground animate-[su-ai-side-panel-in_160ms_ease-out] motion-reduce:animate-none" title={selection.text}>
              <MessageSquareQuote aria-hidden="true" className="size-3 shrink-0" />
              <span className="truncate">{`\u201c${selection.text}\u201d`}</span>
              <button type="button" aria-label="Remove the selection" onClick={() => setSelection(null)} className={cn("inline-flex size-5 shrink-0 items-center justify-center rounded-full hover:bg-primary/15", focusRing)}>
                <X aria-hidden="true" className="size-3" />
              </button>
            </span>
          )}
          {undo && (
            <button
              ref={undoRef}
              type="button"
              onClick={revert}
              className={cn("ml-auto inline-flex h-6 items-center gap-1 rounded-full bg-foreground px-2.5 text-[11.5px] font-medium text-background animate-[su-ai-side-panel-in_160ms_ease-out] motion-reduce:animate-none", focusRing)}
            >
              <Undo2 aria-hidden="true" className="size-3" />
              {`Undo change to ${blockLabel(undo.change.before)}`}
            </button>
          )}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex items-end gap-2 rounded-[12px] bg-background p-1.5 pl-3 shadow-[0_0_0_1px_var(--border)] focus-within:shadow-[0_0_0_1px_var(--ring),0_0_0_3px_color-mix(in_srgb,var(--ring)_25%,transparent)]"
        >
          <textarea
            ref={composer}
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onComposerKey}
            aria-label={`Message ${name}`}
            placeholder={selection ? "Ask about the selected words" : `Message ${name}`}
            className="field-sizing-content max-h-28 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-[13.5px] leading-5 outline-none placeholder:text-muted-foreground"
          />
          {running ? (
            <Button type="button" size="sm" variant="secondary" icon={<Square className="fill-current" />} aria-label="Stop the answer" onClick={stop} className="rounded-full" />
          ) : (
            <Button type="submit" size="sm" icon={<ArrowUp />} aria-label="Send" disabled={!draft.trim()} className="rounded-full" />
          )}
        </form>
      </div>
    </section>
  );

  return (
    <div
      ref={root}
      style={style}
      className={cn("@container relative flex h-(--su-side-panel-height,640px) w-full overflow-hidden rounded-[14px] bg-background text-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      <div ref={pageCol} inert={(sheet && open) || undefined} onPointerUp={() => requestAnimationFrame(readSelection)} onKeyUp={(e) => {
          if (e.shiftKey || e.key === "Shift") readSelection();
        }} className="relative min-w-0 flex-1 overflow-y-auto">
        <article className={cn("mx-auto w-full max-w-(--su-side-panel-page,600px) px-5 pb-16 @min-[560px]:px-10", open || !canAsk ? "pt-8" : "pt-14")}>
          <h2 className="text-[22px] font-semibold leading-8 tracking-[-0.02em] text-balance">{page.title}</h2>
          {page.meta && <p className="mt-1 text-[12.5px] text-muted-foreground">{page.meta}</p>}
          {pageProp === NO_PAGE && <p className="text-[13.5px] text-muted-foreground">No page is open.</p>}
          <div className="mt-6 flex flex-col gap-4">
            {page.blocks.map((b) => (
              <Block key={b.id} block={b} sweep={sweep?.blockId === b.id ? sweep.n : 0} />
            ))}
          </div>
        </article>
        {ask && (
          <button
            type="button"
            onPointerDown={(e) => e.preventDefault()}
            onClick={takeSelection}
            style={{ left: ask.x, top: ask.y }}
            className={cn("absolute z-10 inline-flex h-8 items-center gap-1.5 rounded-full bg-popover px-3 text-[12.5px] font-medium text-popover-foreground shadow-[0_0_0_1px_var(--border),0_8px_20px_-8px_rgb(0_0_0/0.3)] animate-[su-ai-side-panel-in_160ms_ease-out] motion-reduce:animate-none", focusRing)}
          >
            <MessageSquareQuote aria-hidden="true" className="size-3.5" />
            {`Ask ${name} about this`}
          </button>
        )}
        {!open && canAsk && (
          <button
            ref={reopen}
            type="button"
            aria-expanded={false}
            aria-controls={panelId}
            onClick={() => show(true)}
            className={cn("absolute right-3 top-3 z-10 inline-flex h-8 items-center gap-1.5 rounded-full bg-card pl-2 pr-3 text-[12.5px] font-medium shadow-[0_0_0_1px_var(--border),0_2px_8px_-2px_rgb(0_0_0/0.12)] animate-[su-ai-side-panel-in_160ms_ease-out] motion-reduce:animate-none [&_svg]:size-3.5", focusRing)}
          >
            <span aria-hidden="true" className="inline-flex size-5 items-center justify-center rounded-full bg-primary/10 text-primary">
              {mark}
            </span>
            {`Ask ${name}`}
          </button>
        )}
      </div>
      {!canAsk ? null : sheet ? (
        <>
          <div aria-hidden="true" onClick={close} className={cn("absolute inset-0 z-10 bg-black/30 transition-opacity duration-200 motion-reduce:transition-none", open ? "opacity-100" : "pointer-events-none opacity-0")} />
          {panel}
        </>
      ) : (
        <div className="shrink-0 overflow-hidden transition-[width] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none" style={{ width: dockWidth }}>
          {panel}
        </div>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
    </div>
  );
}

function AssistantMessage({ m, name, canUndo, onApply, onDiscard, onRetry }: { m: Message; name: string; canUndo: boolean; onApply: () => void; onDiscard: () => void; onRetry: () => void }) {
  if (m.status === "error")
    return (
      <div role="alert" className="flex items-start gap-2 rounded-[10px] bg-destructive/8 px-3 py-2.5 text-[13px]">
        <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-red-700 dark:text-red-400" />
        <div className="min-w-0 flex-1">
          <p className="font-medium">{`${name} did not respond`}</p>
          <p className="text-[12.5px] text-muted-foreground">{m.error}</p>
        </div>
        <Button size="xs" variant="secondary" icon={<RotateCcw />} onClick={onRetry}>
          Retry
        </Button>
      </div>
    );
  return (
    <div>
      {m.status === "thinking" ? (
        <p className="text-[13px] text-muted-foreground animate-pulse motion-reduce:animate-none">Reading the page…</p>
      ) : (
        <p className="text-[13.5px] leading-[1.6]">
          {(m.chunks ?? []).map((c, k) => (
            <span key={k} className="animate-[su-ai-side-panel-in_150ms_ease-out] motion-reduce:animate-none">
              {c}
            </span>
          ))}
        </p>
      )}
      {m.status === "stopped" && <p className="mt-1 text-[12px] text-muted-foreground">Stopped</p>}
      {m.change && m.status === "done" && <ChangeCard m={m} canUndo={canUndo} onApply={onApply} onDiscard={onDiscard} />}
    </div>
  );
}

function ChangeCard({ m, canUndo, onApply, onDiscard }: { m: Message; canUndo: boolean; onApply: () => void; onDiscard: () => void }) {
  const change = m.change!;
  const before = change.before;
  const after = change.after;
  const state = m.card ?? "pending";
  const decided = state === "applied" || state === "discarded" || state === "stale";
  return (
    <div className="mt-3 overflow-hidden rounded-[12px] shadow-[0_0_0_1px_var(--border)] animate-[su-ai-side-panel-in_160ms_ease-out] motion-reduce:animate-none">
      <p className="border-b border-border bg-muted/50 px-3 py-1.5 text-[11.5px] font-medium text-muted-foreground">{`Edit to ${blockLabel(before)}`}</p>
      <div className="px-3 py-2.5 text-[13px] leading-[1.6]">
        {before.type === "table" && after.type === "table" ? <TableDiff before={before} after={after} /> : <TextDiff a={"text" in before ? before.text : ""} b={"text" in after ? after.text : ""} />}
      </div>
      <div className="grid border-t border-border px-2 py-1.5">
        {/* Both rows share one cell, so swapping them never moves the card. */}
        <div className={cn("[grid-area:1/1] flex items-center gap-1.5 transition-opacity duration-150 motion-reduce:transition-none", decided ? "pointer-events-none opacity-0" : "opacity-100")} inert={decided || undefined}>
          <Button size="xs" icon={<Check />} onClick={onApply} data-su-apply={m.id}>
            Apply
          </Button>
          <Button size="xs" variant="ghost" onClick={onDiscard}>
            Discard
          </Button>
          {state === "undone" && <span className="ml-auto pr-1 text-[11.5px] text-muted-foreground">Undone</span>}
        </div>
        <p aria-hidden={!decided || undefined} className={cn("[grid-area:1/1] flex h-7 items-center gap-1.5 px-1 text-[12px] text-muted-foreground transition-opacity duration-150 motion-reduce:transition-none", decided ? "opacity-100" : "pointer-events-none opacity-0")}>
          {state === "applied" ? <Check aria-hidden="true" className="size-3.5 text-emerald-700 dark:text-emerald-400" /> : <X aria-hidden="true" className="size-3.5" />}
          {state === "applied" ? (canUndo ? "Applied to the page" : "Applied") : state === "stale" ? "Out of date: this block changed since" : "Discarded"}
        </p>
      </div>
    </div>
  );
}

function TextDiff({ a, b }: { a: string; b: string }) {
  const parts = useMemo(() => wordDiff(a, b), [a, b]);
  return (
    <p>
      {parts.map((p, k) =>
        p.kind === "same" ? (
          <span key={k}>{p.text}</span>
        ) : p.kind === "del" ? (
          <del key={k} className="rounded-[3px] bg-red-500/10 text-red-800 decoration-red-700/60 dark:text-red-300">
            <span className="sr-only">Removed: </span>
            {p.text}
          </del>
        ) : (
          <ins key={k} className="rounded-[3px] bg-emerald-500/12 text-emerald-800 no-underline dark:text-emerald-300">
            <span className="sr-only">Added: </span>
            {p.text}
          </ins>
        ),
      )}
    </p>
  );
}

function TableDiff({ before, after }: { before: Extract<PageBlock, { type: "table" }>; after: Extract<PageBlock, { type: "table" }> }) {
  const changed = (r: number, c: number) => before.rows[r]?.[c] !== after.rows[r]?.[c];
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-start text-[12.5px]">
        <thead>
          <tr>
            {after.columns.map((c, k) => (
              <th key={k} scope="col" className="pb-1 pr-3 text-start font-medium text-muted-foreground">
                {before.columns[k] === c ? c : <ins className="rounded-[3px] bg-emerald-500/12 px-0.5 text-emerald-800 no-underline dark:text-emerald-300"><span className="sr-only">Added: </span>{c}</ins>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {after.rows.map((row, r) => (
            <tr key={r} className="border-t border-border">
              {row.map((cell, c) => (
                <td key={c} className="py-1 pr-3 tabular-nums">
                  {changed(r, c) ? <ins className="rounded-[3px] bg-emerald-500/12 px-0.5 text-emerald-800 no-underline dark:text-emerald-300"><span className="sr-only">Added: </span>{cell}</ins> : cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One page block. A new version crossfades in over the old one while a tint washes across, and the height follows. */
function Block({ block, sweep }: { block: PageBlock; sweep: number }) {
  const [shown, setShown] = useState(block);
  const [old, setOld] = useState<PageBlock | null>(null);
  if (shown !== block) {
    setOld(shown);
    setShown(block);
  }
  const box = useRef<HTMLDivElement>(null);
  const lastH = useRef(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const to = el.offsetHeight;
    const from = lastH.current;
    lastH.current = to;
    if (!old || !from || from === to || prefersReducedMotion()) return;
    el.style.height = `${from}px`;
    el.getBoundingClientRect();
    el.style.transition = "height var(--su-dur-glide, 410ms) var(--su-ease-glide, cubic-bezier(.2,.8,.2,1))";
    el.style.height = `${to}px`;
  }, [old, shown]);
  useEffect(() => {
    if (!old) return;
    const t = setTimeout(
      () => {
        setOld(null);
        const el = box.current;
        if (el) {
          el.style.height = "";
          el.style.transition = "";
        }
      },
      prefersReducedMotion() ? 0 : 440,
    );
    return () => clearTimeout(t);
  }, [old]);

  return (
    <div ref={box} data-su-block={block.id} className="relative">
      {sweep > 0 && (
        <span
          key={sweep}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-2 -inset-y-1 rounded-[8px] bg-linear-to-r from-transparent via-[color-mix(in_srgb,var(--primary)_14%,transparent)] to-transparent bg-size-[200%_100%] animate-[su-ai-side-panel-sweep_900ms_ease-out_forwards] motion-reduce:animate-[su-ai-side-panel-tint_600ms_ease-out_forwards]"
        />
      )}
      <div className="grid">
        <div key={`${shown.id}-${sweep}`} className={cn("[grid-area:1/1]", old && "animate-[su-ai-side-panel-in_180ms_ease-out_100ms_backwards] motion-reduce:animate-none")}>
          <BlockBody block={shown} />
        </div>
        {old && (
          <div aria-hidden="true" className="pointer-events-none [grid-area:1/1] animate-[su-ai-side-panel-out_100ms_ease-out_forwards] motion-reduce:hidden">
            <BlockBody block={old} />
          </div>
        )}
      </div>
    </div>
  );
}

function BlockBody({ block: b }: { block: PageBlock }) {
  if (b.type === "heading") return <h3 className="mt-3 text-[16px] font-semibold leading-6">{b.text}</h3>;
  if (b.type === "paragraph")
    return (
      <div>
        {b.label && <p className="mb-1 text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase">{b.label}</p>}
        <p className="text-[15px] leading-[1.7] text-pretty">{b.text}</p>
      </div>
    );
  return (
    <div>
      {b.label && <p className="mb-1.5 text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase">{b.label}</p>}
      <div className="overflow-x-auto rounded-[10px] shadow-[0_0_0_1px_var(--border)]">
        <table className="w-full text-[13.5px]">
          <thead className="bg-muted/50">
            <tr>
              {b.columns.map((c, k) => (
                <th key={k} scope="col" className="px-3 py-2 text-start font-medium">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {b.rows.map((r, i) => (
              <tr key={i} className="border-t border-border">
                {r.map((cell, k) => (
                  <td key={k} className="px-3 py-2 tabular-nums">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AiSidePanel;
