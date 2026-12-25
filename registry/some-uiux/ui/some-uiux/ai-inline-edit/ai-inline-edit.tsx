"use client";
/**
 * AI Inline Edit: plain paragraphs you write in, with AI edits made in place. Select words (or leave the caret in a
 * sentence) and press Cmd/Ctrl+K: a small prompt opens under the text with preset actions or room to type your own.
 * The new wording streams into the paragraph as a word diff, each change can be kept or dropped on its own or all at once,
 * and the result can be undone. At the end of a paragraph that trails off, a suggestion waits as ghost text for Tab.
 */

import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Check, CornerDownLeft, Sparkles, Square, Undo2, X } from "lucide-react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { cn, focusRing, orSample } from "@/lib/some-uiux/utils";
import {
  DEFAULT_ACTIONS,
  isHunk,
  joinEdit,
  resolve,
  SAMPLE_DOCUMENT,
  scriptedCompletion,
  scriptedEdit,
  streamDiff,
  toHunks,
  type CompletionRequest,
  type EditorDocument,
  type EditRequest,
  type Hunk,
  type QuickAction,
} from "./ai-inline-edit-data";

export { DEFAULT_ACTIONS, scriptedCompletion, scriptedEdit, streamDiff } from "./ai-inline-edit-data";
export type { CompletionRequest, EditorDocument, EditRequest, QuickAction } from "./ai-inline-edit-data";

export interface AiInlineEditProps {
  defaultDocument?: EditorDocument;
  /** Returns the replacement for the selection, streamed or whole. Stop aborts the signal. Without it only the sample draft can be rewritten, by a script. */
  onRequestEdit?: (request: EditRequest, signal: AbortSignal) => Promise<string> | AsyncIterable<string>;
  /** Returns ghost text to finish a paragraph, or null. Typing or moving the caret aborts it. Without it only the sample draft gets some. */
  onSuggest?: ((request: CompletionRequest, signal: AbortSignal) => Promise<string | null>) | null;
  actions?: QuickAction[];
  onChange?: (document: EditorDocument) => void;
  author?: { name: string; avatar?: string };
  className?: string;
}

interface Para {
  id: string;
  text: string;
  /** Bumped when the text is replaced from outside the paragraph, to remount it. */
  v: number;
}

interface Session {
  pid: string;
  before: string;
  original: string;
  after: string;
  instruction: string;
  action: string | null;
  received: string;
  status: "streaming" | "review" | "error";
  stopped: boolean;
  decided: Record<number, "keep" | "drop">;
  error?: string;
}

interface PromptState {
  pid: string;
  start: number;
  end: number;
  /** What the prompt acts on: the reader's selection, or the sentence around a caret. */
  scope?: "selection" | "sentence";
  x: number;
  y: number;
}

const PROMPT_W = 320;
const GHOST_DELAY = 650;

function isIterable(x: unknown): x is AsyncIterable<string> {
  return !!x && typeof x === "object" && Symbol.asyncIterator in x;
}

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

function textOf(el: HTMLElement): string {
  let s = "";
  el.childNodes.forEach((n) => {
    if (n instanceof HTMLElement && n.hasAttribute("data-su-ghost")) return;
    s += n.textContent ?? "";
  });
  return s;
}

/** Offset of a DOM point inside a paragraph, counting only its own text. */
function offsetIn(el: HTMLElement, node: Node, offset: number): number {
  const r = document.createRange();
  r.selectNodeContents(el);
  r.setEnd(node, offset);
  const frag = r.cloneContents();
  frag.querySelectorAll("[data-su-ghost]").forEach((g) => g.remove());
  return frag.textContent?.length ?? 0;
}

/** A DOM range over [start, end) of a paragraph's text. */
function rangeIn(el: HTMLElement, start: number, end: number): Range {
  const r = document.createRange();
  let at = 0;
  let set = false;
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => ((n.parentElement?.closest("[data-su-ghost]") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)) });
  let last: Text | null = null;
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
    const len = n.data.length;
    if (!set && start <= at + len) {
      r.setStart(n, start - at);
      set = true;
    }
    if (set && end <= at + len) {
      r.setEnd(n, end - at);
      return r;
    }
    at += len;
    last = n;
  }
  if (!set) r.setStart(last ?? el, last ? last.data.length : 0);
  r.setEnd(last ?? el, last ? last.data.length : 0);
  return r;
}

function placeCaret(el: HTMLElement, at: number) {
  el.focus({ preventScroll: true });
  const r = rangeIn(el, at, at);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(r);
}

/** Grows [start, end) to whole words; a caret takes the sentence around it. */
function growSelection(text: string, start: number, end: number): [number, number] {
  if (start === end) {
    let s = start;
    while (s > 0 && !/[.!?]\s/.test(text.slice(s - 2, s))) s--;
    let e = end;
    while (e < text.length && !/[.!?]/.test(text[e - 1] ?? "")) e++;
    return [s, Math.max(s, e)];
  }
  let s = start;
  let e = end;
  while (s > 0 && /\S/.test(text[s - 1])) s--;
  while (e < text.length && /\S/.test(text[e])) e++;
  while (e > s && /\s/.test(text[e - 1])) e--;
  return [s, e];
}

type Highlights = { set: (name: string, h: unknown) => void; delete: (name: string) => void };
const highlights = (): Highlights | null => (typeof CSS !== "undefined" && "highlights" in CSS ? (CSS as unknown as { highlights: Highlights }).highlights : null);
const highlightCtor = () => (typeof window !== "undefined" ? (window as unknown as { Highlight?: new (...r: Range[]) => unknown }).Highlight : undefined);


const EMPTY_DOCUMENT: EditorDocument = { title: "", paragraphs: [""] };

export function AiInlineEdit(props: AiInlineEditProps) {
  // The sample draft shows when no data is given, and only it is rewritten by the script.
  const data = orSample(props, { defaultDocument: SAMPLE_DOCUMENT, author: { name: "Dario Mendes" } });
  return <AiInlineEditView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function AiInlineEditView({ data, sample }: { data: AiInlineEditProps; sample: boolean }) {
  const { defaultDocument = EMPTY_DOCUMENT, onRequestEdit, onSuggest = sample ? scriptedCompletion : null, actions = DEFAULT_ACTIONS, onChange, author, className } = data;
  const canEdit = sample || !!onRequestEdit;
  const id = useId();
  // CSS highlight names are global: make them unique to this editor.
  const hlTarget = `su-ai-inline-target-${id.replace(/[^\w-]/g, "")}`;
  const hlAccepted = `su-ai-inline-accepted-${id.replace(/[^\w-]/g, "")}`;
  const glowTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const sessionRef = useRef<Session | null>(null);
  // Ids are positional at first (the same on the server and in the browser), then counted up for new paragraphs.
  const [paras, setParas] = useState<Para[]>(() => defaultDocument.paragraphs.map((text, k) => ({ id: `p${k}`, text, v: 0 })));
  const seq = useRef(defaultDocument.paragraphs.length);
  const [session, setSession] = useState<Session | null>(null);
  const [prompt, setPrompt] = useState<PromptState | null>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [bubble, setBubble] = useState<{ x: number; y: number } | null>(null);
  const [receipt, setReceipt] = useState<{ pid: string; before: string; after: string; kept: number; total: number } | null>(null);
  const [status, setStatus] = useState("");
  const [mod, setMod] = useState("Ctrl");
  useEffect(() => {
    if (isMac()) setMod("\u2318");
  }, []);

  const column = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const live = useRef(new Map<string, string>());
  const elems = useRef(new Map<string, HTMLElement>());
  const abort = useRef<AbortController | null>(null);
  const ghostAbort = useRef<AbortController | null>(null);
  const ghostTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const changeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const raf = useRef(0);
  const history = useRef<{ undo: { pid: string; before: string; after: string }[]; redo: { pid: string; before: string; after: string }[] }>({ undo: [], redo: [] });
  const pendingFocus = useRef<{ pid: string; at: number } | null>(null);
  const latest = useRef({ onRequestEdit, onSuggest, onChange, paras, title: defaultDocument.title });
  useLayoutEffect(() => {
    latest.current = { onRequestEdit, onSuggest, onChange, paras, title: defaultDocument.title };
  });

  useEffect(
    () => () => {
      abort.current?.abort();
      ghostAbort.current?.abort();
      clearTimeout(ghostTimer.current);
      clearTimeout(changeTimer.current);
      clearTimeout(glowTimer.current);
      cancelAnimationFrame(raf.current);
      highlights()?.delete(hlTarget);
      highlights()?.delete(hlAccepted);
    },
    [hlAccepted, hlTarget],
  );

  const textFor = useCallback((p: Para) => live.current.get(p.id) ?? p.text, []);
  const emitChange = useCallback(
    (now = false) => {
      clearTimeout(changeTimer.current);
      const fire = () => latest.current.onChange?.({ title: latest.current.title, paragraphs: latest.current.paras.map((p) => live.current.get(p.id) ?? p.text) });
      if (now) fire();
      else changeTimer.current = setTimeout(fire, 400);
    },
    [],
  );

  // Focus requested by a structural change lands after the new paragraph mounts.
  useLayoutEffect(() => {
    const f = pendingFocus.current;
    if (!f) return;
    const el = elems.current.get(f.pid);
    if (!el) return;
    pendingFocus.current = null;
    placeCaret(el, f.at);
  });

  const replaceText = useCallback(
    (pid: string, text: string) => {
      live.current.set(pid, text);
      setParas((ps) => ps.map((p) => (p.id === pid ? { ...p, text, v: p.v + 1 } : p)));
    },
    [],
  );

  /* ── Ghost text ── */
  const removeGhost = useCallback(() => {
    clearTimeout(ghostTimer.current);
    ghostAbort.current?.abort();
    column.current?.querySelectorAll("[data-su-ghost]").forEach((g) => g.remove());
  }, []);
  const caretAtEnd = (el: HTMLElement) => {
    const sel = window.getSelection();
    if (!sel || !sel.isCollapsed || !sel.rangeCount || !el.contains(sel.anchorNode)) return false;
    return offsetIn(el, sel.anchorNode!, sel.anchorOffset) >= textOf(el).length;
  };
  const scheduleGhost = useCallback(
    (pid: string) => {
      removeGhost();
      const suggest = latest.current.onSuggest;
      if (!suggest) return;
      ghostTimer.current = setTimeout(async () => {
        const el = elems.current.get(pid);
        if (!el || !caretAtEnd(el)) return;
        const ctrl = new AbortController();
        ghostAbort.current = ctrl;
        const text = textOf(el);
        try {
          const g = await suggest({ text, paragraph: latest.current.paras.findIndex((p) => p.id === pid), document: { title: latest.current.title, paragraphs: latest.current.paras.map((p) => live.current.get(p.id) ?? p.text) } }, ctrl.signal);
          if (ctrl.signal.aborted || !g || !el.isConnected || !caretAtEnd(el) || textOf(el) !== text) return;
          const span = document.createElement("span");
          span.setAttribute("data-su-ghost", "");
          span.setAttribute("contenteditable", "false");
          span.setAttribute("aria-hidden", "true");
          span.className = "pointer-events-none select-none text-muted-foreground/70";
          span.textContent = g;
          el.appendChild(span);
          // Keep the caret before the ghost.
          placeCaret(el, text.length);
        } catch {
          /* aborted or failed: no ghost */
        }
      }, GHOST_DELAY);
    },
    [removeGhost],
  );
  const acceptGhost = (el: HTMLElement, pid: string) => {
    const g = el.querySelector<HTMLElement>("[data-su-ghost]");
    if (!g) return false;
    const add = g.textContent ?? "";
    g.remove();
    const before = textOf(el);
    el.appendChild(document.createTextNode(add));
    el.normalize();
    const text = textOf(el);
    live.current.set(pid, text);
    placeCaret(el, text.length);
    const H = highlightCtor();
    const hl = highlights();
    if (H && hl && !prefersReducedMotion()) {
      hl.set(hlAccepted, new H(rangeIn(el, before.length, text.length)));
      clearTimeout(glowTimer.current);
      glowTimer.current = setTimeout(() => hl.delete(hlAccepted), 900);
    }
    setStatus("Suggestion accepted.");
    emitChange(true);
    return true;
  };

  /* ── Selection bubble ── */
  const readBubble = useCallback(() => {
    const col = column.current;
    const sel = window.getSelection();
    if (!col || !sel || sel.isCollapsed || !sel.rangeCount || prompt || session) return setBubble(null);
    const r = sel.getRangeAt(0);
    const pa = (r.startContainer instanceof Element ? r.startContainer : r.startContainer.parentElement)?.closest<HTMLElement>("[data-su-pid]");
    const pb = (r.endContainer instanceof Element ? r.endContainer : r.endContainer.parentElement)?.closest<HTMLElement>("[data-su-pid]");
    if (!pa || pa !== pb || !col.contains(pa) || !sel.toString().trim()) return setBubble(null);
    const rect = r.getBoundingClientRect();
    const c = col.getBoundingClientRect();
    setBubble({ x: Math.min(Math.max(0, rect.left - c.left + rect.width / 2 - 40), c.width - 96), y: rect.top - c.top - 36 });
  }, [prompt, session]);
  useEffect(() => {
    const on = () => requestAnimationFrame(readBubble);
    document.addEventListener("selectionchange", on);
    return () => document.removeEventListener("selectionchange", on);
  }, [readBubble]);

  /* ── Prompt ── */
  const openPrompt = useCallback(() => {
    const col = column.current;
    const sel = window.getSelection();
    if (!canEdit || !col || !sel || !sel.rangeCount) return;
    const r = sel.getRangeAt(0);
    const el = (r.startContainer instanceof Element ? r.startContainer : r.startContainer.parentElement)?.closest<HTMLElement>("[data-su-pid]");
    if (!el || !col.contains(el)) return;
    removeGhost();
    const text = textOf(el);
    if (!text.trim()) return;
    const endEl = (r.endContainer instanceof Element ? r.endContainer : r.endContainer.parentElement)?.closest<HTMLElement>("[data-su-pid]");
    const a = offsetIn(el, r.startContainer, r.startOffset);
    // Only the first paragraph of a multi-paragraph selection is edited.
    const b = endEl === el ? offsetIn(el, r.endContainer, r.endOffset) : text.length;
    const [start, end] = growSelection(text, Math.min(a, b), Math.max(a, b));
    if (end <= start) return;
    const range = rangeIn(el, start, end);
    const rect = range.getBoundingClientRect();
    const c = col.getBoundingClientRect();
    const H = highlightCtor();
    const hl = highlights();
    if (H && hl) hl.set(hlTarget, new H(range));
    setBubble(null);
    setQuery("");
    setActive(0);
    setPrompt({ pid: el.dataset.suPid!, start, end, scope: a === b ? "sentence" : "selection", x: Math.min(Math.max(0, rect.left - c.left), Math.max(0, c.width - PROMPT_W)), y: rect.bottom - c.top + 8 });
    requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
  }, [canEdit, removeGhost, hlTarget]);

  const closePrompt = (restore: boolean) => {
    const p = prompt;
    setPrompt(null);
    highlights()?.delete(hlTarget);
    if (restore && p) {
      const el = elems.current.get(p.pid);
      if (el) {
        el.focus({ preventScroll: true });
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(rangeIn(el, p.start, p.end));
      }
    }
  };

  /* ── Edit session ── */
  const run = useCallback(
    async (p: PromptState, instruction: string, action: string | null) => {
      const para = latest.current.paras.find((x) => x.id === p.pid);
      if (!para) return;
      const text = live.current.get(p.pid) ?? para.text;
      const before = text.slice(0, p.start);
      const original = text.slice(p.start, p.end);
      const after = text.slice(p.end);
      abort.current?.abort();
      const ctrl = new AbortController();
      abort.current = ctrl;
      highlights()?.delete(hlTarget);
      setPrompt(null);
      setReceipt(null);
      // The paragraph goes read-only while the rewrite streams; keep its text in state for the remount.
      setParas((ps) => ps.map((x) => (x.id === p.pid ? { ...x, text, v: x.v + 1 } : x)));
      setSession({ pid: p.pid, before, original, after, instruction, action, received: "", status: "streaming", stopped: false, decided: {} });
      setStatus("Rewriting the selection.");
      const request: EditRequest = { text: original, instruction, action, before, after, paragraph: latest.current.paras.findIndex((x) => x.id === p.pid) };
      try {
        const res = (latest.current.onRequestEdit ?? scriptedEdit)(request, ctrl.signal);
        const source = isIterable(res) ? res : await res;
        // Buffered deltas drain on a frame loop in whole words.
        let buffer = "";
        let shown = "";
        let ended = false;
        let last = 0;
        let acc = 0;
        const reduced = prefersReducedMotion();
        const drained = new Promise<void>((done) => {
          const frame = (t: number) => {
            acc += last ? Math.min(64, t - last) : 30;
            last = t;
            const ws = buffer.match(/\S+\s*/g) ?? [];
            const ready = ended ? ws : ws.slice(0, -1).length ? ws.slice(0, -1) : [];
            if (ready.length && (acc >= 30 || reduced)) {
              acc = 0;
              const n = reduced ? ready.length : Math.max(1, Math.ceil(ready.length / 3));
              const chunk = ready.slice(0, n).join("");
              buffer = buffer.slice(chunk.length);
              shown += chunk;
              const now = shown;
              setSession((s) => (s && s.pid === p.pid && s.status === "streaming" ? { ...s, received: now } : s));
            }
            if (ended && !buffer.trim()) return done();
            raf.current = requestAnimationFrame(frame);
          };
          raf.current = requestAnimationFrame(frame);
        });
        if (typeof source === "string") buffer += source;
        else
          for await (const d of source) {
            if (ctrl.signal.aborted) return;
            buffer += d;
          }
        ended = true;
        await drained;
        if (ctrl.signal.aborted) return;
        setSession((s) => (s && s.pid === p.pid ? { ...s, received: shown.trimEnd() + (/\s$/.test(original) ? " " : ""), status: "review" } : s));
      } catch (e) {
        if (ctrl.signal.aborted) return;
        cancelAnimationFrame(raf.current);
        setSession((s) => (s && s.pid === p.pid ? { ...s, status: "error", error: e instanceof Error && e.message ? e.message : "The rewrite failed." } : s));
        setStatus("The rewrite failed.");
      }
    },
    [hlTarget],
  );

  useLayoutEffect(() => {
    sessionRef.current = session;
  });

  const parts = useMemo(() => {
    if (!session) return [];
    const open = session.status === "streaming";
    const ops = streamDiff(session.original, session.received, open || session.stopped);
    // Stopped: what the stream did not reach stays as it was.
    return toHunks(session.stopped ? ops.map((o) => (o.kind === "pending" ? { ...o, kind: "same" as const } : o)) : ops);
  }, [session]);
  const hunks = parts.filter(isHunk);
  const undecided = hunks.filter((h) => !session?.decided[h.id]);

  // Streaming starts: the prompt input is gone, so focus moves to Stop once the layer is placed.
  const streaming = session?.status === "streaming";
  useEffect(() => {
    if (!streaming) return;
    const t = requestAnimationFrame(() => requestAnimationFrame(() => layer.current?.querySelector<HTMLElement>("[data-su-stop]")?.focus({ preventScroll: true })));
    return () => cancelAnimationFrame(t);
  }, [streaming]);

  // Review starts: announce and focus the first change.
  const reviewing = session?.status === "review";
  useEffect(() => {
    if (!reviewing) return;
    const n = hunks.length;
    setStatus((session?.stopped ? "Stopped. " : "") + (n ? `${n} ${n === 1 ? "change" : "changes"} to review. Enter keeps one, Backspace drops it, ${mod}+Enter keeps all, Escape drops all.` : "No changes were suggested."));
    // The first change takes focus; with nothing to review, the bar's Close does.
    requestAnimationFrame(() => (column.current?.querySelector<HTMLElement>("[data-su-hunk]") ?? layer.current?.querySelector<HTMLElement>("[data-su-close]"))?.focus({ preventScroll: true }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per review
  }, [reviewing]);
  const failed = session?.status === "error";
  useEffect(() => {
    if (!failed) return;
    const t = requestAnimationFrame(() => requestAnimationFrame(() => layer.current?.querySelector<HTMLElement>("[data-su-retry]")?.focus({ preventScroll: true })));
    return () => cancelAnimationFrame(t);
  }, [failed]);

  const finish = (decided: Record<number, "keep" | "drop">) => {
    const s0 = session;
    if (!s0) return;
    const keep = new Set(Object.entries(decided).filter(([, d]) => d === "keep").map(([k]) => Number(k)));
    const middle = resolve(parts, keep);
    const oldText = s0.before + s0.original + s0.after;
    const newText = keep.size ? joinEdit(s0.before, middle, s0.after) : oldText;
    const caret = (keep.size ? joinEdit(s0.before, middle, "") : s0.before + s0.original).length;
    if (newText !== oldText) {
      history.current.undo.push({ pid: s0.pid, before: oldText, after: newText });
      history.current.redo = [];
    }
    setSession(null);
    replaceText(s0.pid, newText);
    pendingFocus.current = { pid: s0.pid, at: caret };
    setReceipt({ pid: s0.pid, before: oldText, after: newText, kept: keep.size, total: hunks.length });
    setStatus(keep.size ? `Applied ${keep.size} of ${hunks.length} ${hunks.length === 1 ? "change" : "changes"}. ${mod}+Z outside the text undoes it.` : "Kept the original text.");
    emitChange(true);
  };

  const decide = (h: Hunk, d: "keep" | "drop") => {
    if (!session) return;
    const decided = { ...session.decided, [h.id]: d };
    const left = hunks.filter((x) => !decided[x.id]);
    if (!left.length) return finish(decided);
    setSession({ ...session, decided });
    setStatus(`${d === "keep" ? "Kept" : "Dropped"}. ${left.length} left.`);
    const next = left.find((x) => x.id > h.id) ?? left[0];
    requestAnimationFrame(() => column.current?.querySelector<HTMLElement>(`[data-su-hunk="${next.id}"]`)?.focus({ preventScroll: true }));
  };
  const decideAll = (d: "keep" | "drop") => {
    if (!session) return;
    const decided = { ...session.decided };
    for (const h of hunks) decided[h.id] ??= d;
    finish(decided);
  };
  const stop = () => {
    abort.current?.abort();
    cancelAnimationFrame(raf.current);
    if (!session) return;
    if (!session.received.trim()) {
      replaceText(session.pid, session.before + session.original + session.after);
      pendingFocus.current = { pid: session.pid, at: (session.before + session.original).length };
      setSession(null);
      setStatus("Stopped before any words arrived.");
      return;
    }
    setSession({ ...session, status: "review", stopped: true });
  };
  const cancelSession = () => {
    if (!session) return;
    abort.current?.abort();
    replaceText(session.pid, session.before + session.original + session.after);
    pendingFocus.current = { pid: session.pid, at: (session.before + session.original).length };
    setSession(null);
  };

  const undo = (redo = false) => {
    // Nothing moves while an edit is under review; finishing it would overwrite the paragraph.
    if (sessionRef.current) return false;
    const h = history.current;
    const step = (redo ? h.redo : h.undo).pop();
    if (!step) return false;
    (redo ? h.undo : h.redo).push(step);
    if (!latest.current.paras.some((p) => p.id === step.pid)) return false;
    const text = redo ? step.after : step.before;
    replaceText(step.pid, text);
    // The receipt (and its Undo button) goes away: put the caret back in the paragraph.
    pendingFocus.current = { pid: step.pid, at: text.length };
    setReceipt(null);
    setStatus(redo ? "Edit redone." : "Edit undone.");
    emitChange(true);
    return true;
  };

  /* ── Keys ── */
  const onRootKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const modKey = e.metaKey || e.ctrlKey;
    if (modKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (prompt) closePrompt(true);
      else if (!session) openPrompt();
      return;
    }
    if (session?.status === "review" && modKey && e.key === "Enter") {
      e.preventDefault();
      return decideAll("keep");
    }
    if (e.key === "Escape") {
      if (session?.status === "streaming") {
        e.preventDefault();
        return stop();
      }
      if (session?.status === "review") {
        e.preventDefault();
        return decideAll("drop");
      }
      if (session?.status === "error") {
        e.preventDefault();
        return cancelSession();
      }
    }
    if (modKey && e.key.toLowerCase() === "z" && !(e.target as HTMLElement).isContentEditable && !(e.target instanceof HTMLInputElement)) {
      if (undo(e.shiftKey)) e.preventDefault();
    }
  };

  const onParaKey = (e: KeyboardEvent<HTMLElement>, pid: string) => {
    const el = e.currentTarget;
    const ghost = el.querySelector("[data-su-ghost]");
    if (e.key === "Tab" && ghost && !e.shiftKey) {
      e.preventDefault();
      acceptGhost(el, pid);
      return;
    }
    if (e.key === "Escape" && ghost) {
      e.preventDefault();
      e.stopPropagation();
      removeGhost();
      setStatus("Suggestion dismissed.");
      return;
    }
    if (ghost && e.key !== "Shift" && e.key !== "Meta" && e.key !== "Control" && e.key !== "Alt") removeGhost();
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const at = offsetIn(el, sel.anchorNode ?? el, sel.anchorOffset);
    const text = textOf(el);
    const i = latest.current.paras.findIndex((p) => p.id === pid);
    if (e.key === "Enter" && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      const r = sel.getRangeAt(0);
      const end = offsetIn(el, r.endContainer, r.endOffset);
      const left = text.slice(0, Math.min(at, end));
      const right = text.slice(Math.max(at, end));
      const nid = `p${seq.current++}`;
      live.current.set(pid, left);
      live.current.set(nid, right);
      setParas((ps) => {
        const out = [...ps];
        out.splice(i, 1, { id: pid, text: left, v: (ps[i]?.v ?? 0) + 1 }, { id: nid, text: right, v: 0 });
        return out;
      });
      pendingFocus.current = { pid: nid, at: 0 };
      emitChange();
      return;
    }
    if (e.key === "Backspace" && sel.isCollapsed && at === 0 && i > 0) {
      e.preventDefault();
      const prev = latest.current.paras[i - 1];
      if (sessionRef.current?.pid === prev.id) {
        setStatus("Finish reviewing the paragraph above first.");
        return;
      }
      const prevText = live.current.get(prev.id) ?? prev.text;
      live.current.set(prev.id, prevText + text);
      live.current.delete(pid);
      setParas((ps) => ps.filter((p) => p.id !== pid).map((p) => (p.id === prev.id ? { ...p, text: prevText + text, v: p.v + 1 } : p)));
      pendingFocus.current = { pid: prev.id, at: prevText.length };
      emitChange();
    }
  };

  const onParaInput = (pid: string, el: HTMLElement) => {
    live.current.set(pid, textOf(el));
    // Typing after an AI edit makes its undo step stale: drop it rather than throw the typing away later.
    const h = history.current;
    h.undo = h.undo.filter((x) => x.pid !== pid);
    h.redo = h.redo.filter((x) => x.pid !== pid);
    setReceipt(null);
    emitChange();
    scheduleGhost(pid);
  };

  const promptOptions = useMemo(() => {
    const q = query.trim();
    const list: { key: string; label: ReactNode; text: string; action: string | null }[] = [];
    if (q) list.push({ key: "free", label: <>Ask: <span className="font-medium">{q}</span></>, text: q, action: null });
    for (const a of actions) list.push({ key: a.id, label: a.label, text: a.instruction, action: a.id });
    return list;
  }, [actions, query]);
  const onPromptKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!prompt) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a + (e.key === "ArrowDown" ? 1 : promptOptions.length - 1)) % promptOptions.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const o = promptOptions[Math.min(active, promptOptions.length - 1)];
      if (o) void run(prompt, o.text, o.action);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closePrompt(true);
    }
  };

  // Close the prompt on a press outside it.
  useEffect(() => {
    if (!prompt) return;
    const onDown = (e: PointerEvent) => {
      if (layer.current?.contains(e.target as Node)) return;
      setPrompt(null);
      highlights()?.delete(hlTarget);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [prompt, hlTarget]);

  // The receipt leaves after a while unless it has focus.
  useEffect(() => {
    if (!receipt) return;
    const t = setTimeout(() => {
      if (!layer.current?.contains(document.activeElement)) setReceipt(null);
    }, 6000);
    return () => clearTimeout(t);
  }, [receipt]);

  // Where the floating layer sits: under the selection for the prompt, under the paragraph otherwise.
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const layerPid = session?.pid ?? receipt?.pid ?? null;
  useLayoutEffect(() => {
    const col = column.current;
    if (!col) return;
    const place = (x: number, y: number) => setAnchor((a) => (a && a.x === x && a.y === y ? a : { x, y }));
    if (prompt) return place(prompt.x, prompt.y);
    const el = layerPid ? col.querySelector<HTMLElement>(`[data-su-block="${layerPid}"]`) : null;
    if (!el) return setAnchor((a) => (a ? null : a));
    const c = col.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    place(Math.max(0, Math.min(r.left - c.left, c.width - PROMPT_W)), r.bottom - c.top + 8);
  }, [prompt, layerPid, parts, receipt, paras]);

  const layerMode = prompt ? "prompt" : session ? session.status : receipt ? "receipt" : null;
  const listId = `${id}-actions`;

  return (
    <div onKeyDown={onRootKey} className={cn("@container w-full max-w-[720px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}>
      <MotionStyle />
      <style>{`::highlight(${hlTarget}){background-color:color-mix(in srgb,var(--primary) 16%,transparent)}::highlight(${hlAccepted}){background-color:color-mix(in srgb,var(--color-emerald-500) 30%,transparent)}`}</style>
      <header className="flex items-center gap-3 border-b border-border px-5 py-3 @max-[559px]:px-4">
        {author && <Avatar label={author.name} src={author.avatar} size="sm" shape="circle" decorative />}
        <div className="min-w-0 flex-1">
          {author && <p className="truncate text-[13px] font-medium leading-5">{author.name}</p>}
          <p className="truncate text-[11.5px] leading-4 text-muted-foreground">Draft, saved on this device</p>
        </div>
        {canEdit && <span className="hidden items-center gap-1 text-[11.5px] text-muted-foreground @min-[420px]:inline-flex" aria-hidden="true">
          <Sparkles className="size-3.5" />
          <span className="mr-0.5">Rewrite with AI</span>
          <Kbd size="sm">{mod}</Kbd>
          <Kbd size="sm">K</Kbd>
        </span>}
      </header>

      <div ref={column} role="region" aria-label={defaultDocument.title ? `Document: ${defaultDocument.title}` : "Document"} className="su-scroll-auto relative max-h-(--su-inline-edit-height,460px) overflow-y-auto px-10 pb-16 pt-7 @max-[559px]:px-5">
        {defaultDocument.title && <h2 className="text-[24px] font-semibold leading-8 tracking-[-0.02em] @max-[559px]:text-[20px] @max-[559px]:leading-7">{defaultDocument.title}</h2>}
        <div className="mt-4 flex flex-col gap-3.5">
          {paras.map((p, i) =>
            session?.pid === p.id ? (
              <SessionParagraph key={`s-${p.id}`} pid={p.id} session={session} parts={parts} onDecide={decide} />
            ) : (
              <Paragraph
                key={`${p.id}-${p.v}`}
                pid={p.id}
                text={textFor(p)}
                label={`Paragraph ${i + 1}`}
                register={(el) => (el ? elems.current.set(p.id, el) : elems.current.delete(p.id))}
                onInput={onParaInput}
                onKey={onParaKey}
                onBlur={removeGhost}
              />
            ),
          )}
        </div>

        {canEdit && bubble && !prompt && !session && (
          <button
            type="button"
            onPointerDown={(e) => e.preventDefault()}
            onClick={openPrompt}
            style={{ left: bubble.x, top: bubble.y }}
            className={cn("absolute z-10 inline-flex h-7 items-center gap-1.5 rounded-full bg-foreground px-2.5 text-[12px] font-medium text-background shadow-[0_6px_16px_-6px_rgb(0_0_0/0.4)] animate-[su-ai-inline-edit-in_140ms_ease-out] motion-reduce:animate-none", focusRing)}
          >
            <Sparkles aria-hidden="true" className="size-3.5" />
            Edit
            <span className="text-background/70">{`${mod}K`}</span>
          </button>
        )}

        {layerMode && anchor && (
          <div
            ref={layer}
            style={{ left: anchor.x, top: anchor.y, width: `min(${PROMPT_W}px, 100%)` }}
            className="absolute z-20 overflow-hidden rounded-[12px] bg-popover text-popover-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_12px_32px_-12px_rgb(0_0_0/0.3)] transition-[top,left] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none"
          >
            <div key={layerMode} className="animate-[su-ai-inline-edit-in_160ms_ease-out] motion-reduce:animate-none">
              {layerMode === "prompt" && prompt && (
                <div role="dialog" aria-label="Edit with AI" aria-describedby={`${listId}-scope`}>
                  <p id={`${listId}-scope`} className="border-b border-border px-3 pb-1.5 pt-2 text-[11.5px] text-muted-foreground">
                    {prompt.scope === "sentence" ? "No words highlighted, so this rewrites the sentence around the caret." : "Rewrites the highlighted words only."}
                  </p>
                  <div className="flex items-center gap-2 border-b border-border px-3">
                    <Sparkles aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                    <input
                      ref={input}
                      role="combobox"
                      aria-expanded="true"
                      aria-controls={listId}
                      aria-activedescendant={`${listId}-${Math.min(active, promptOptions.length - 1)}`}
                      aria-label="How should the selection change?"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setActive(0);
                      }}
                      onKeyDown={onPromptKey}
                      placeholder="Describe the change…"
                      className="h-10 min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-muted-foreground"
                    />
                  </div>
                  <ul id={listId} role="listbox" aria-label="Quick actions" className="p-1">
                    {promptOptions.map((o, k) => (
                      <li
                        key={o.key}
                        id={`${listId}-${k}`}
                        role="option"
                        aria-selected={k === active}
                        onPointerMove={() => setActive(k)}
                        onPointerDown={(e) => e.preventDefault()}
                        onClick={() => void run(prompt, o.text, o.action)}
                        className={cn("flex h-8 cursor-default items-center gap-2 truncate rounded-[8px] px-2.5 text-[13px]", k === active && "bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)]")}
                      >
                        <span className="min-w-0 flex-1 truncate">{o.label}</span>
                        {k === active && <CornerDownLeft aria-hidden="true" className="size-3.5 text-muted-foreground" />}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {layerMode === "streaming" && (
                <div className="flex items-center gap-2 px-3 py-2">
                  <Spinner label="" className="size-3.5 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate text-[12.5px] text-muted-foreground">Rewriting…</span>
                  <Button size="xs" variant="secondary" icon={<Square className="fill-current" />} onClick={stop} data-su-stop="">
                    Stop
                  </Button>
                </div>
              )}
              {layerMode === "review" && (
                <div className="flex flex-wrap items-center gap-1.5 px-3 py-2">
                  <span className="min-w-0 flex-1 text-[12.5px] text-muted-foreground tabular-nums">{hunks.length ? `${undecided.length} of ${hunks.length} left` : "Nothing to change here"}</span>
                  {hunks.length > 0 && (
                    <Button size="xs" icon={<Check />} onClick={() => decideAll("keep")}>
                      Keep all
                    </Button>
                  )}
                  <Button size="xs" variant="ghost" icon={<X />} onClick={() => decideAll("drop")} data-su-close="">
                    {hunks.length ? "Drop all" : "Close"}
                  </Button>
                </div>
              )}
              {layerMode === "error" && session && (
                <div role="alert" className="flex flex-wrap items-center gap-1.5 px-3 py-2">
                  <span className="min-w-0 flex-1 text-[12.5px]">{session.error}</span>
                  <Button
                    size="xs"
                    variant="secondary"
                    data-su-retry=""
                    onClick={() => {
                      const el = session;
                      cancelSession();
                      requestAnimationFrame(() => void run({ pid: el.pid, start: el.before.length, end: el.before.length + el.original.length, x: 0, y: 0 }, el.instruction, el.action));
                    }}
                  >
                    Try again
                  </Button>
                  <Button size="xs" variant="ghost" onClick={cancelSession}>
                    Close
                  </Button>
                </div>
              )}
              {layerMode === "receipt" && receipt && (
                <div className="flex items-center gap-2 px-3 py-2">
                  <Check aria-hidden="true" className="size-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" strokeWidth={2.5} />
                  <span className="min-w-0 flex-1 truncate text-[12.5px]">{receipt.kept ? `Applied ${receipt.kept} of ${receipt.total}` : "Original kept"}</span>
                  {receipt.kept > 0 && (
                    <Button size="xs" variant="ghost" icon={<Undo2 />} onClick={() => undo()}>
                      Undo
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {(canEdit || onSuggest) && <footer className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border px-5 py-2.5 text-[11.5px] text-muted-foreground transition-opacity duration-150 @max-[559px]:px-4 motion-reduce:transition-none", session && "opacity-0")} aria-hidden={session ? true : undefined}>
        {canEdit && <span>
          Highlight words, then <Kbd size="sm">{mod}</Kbd> <Kbd size="sm">K</Kbd>
        </span>}
        {onSuggest && <span>
          Grey ending: <Kbd size="sm">Tab</Kbd> keeps, <Kbd size="sm">Esc</Kbd> clears
        </span>}
      </footer>}
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
    </div>
  );
}

/** One uncontrolled paragraph: rendered once, so typing never re-renders it and the caret never jumps. */
const Paragraph = memo(function Paragraph({
  pid,
  text,
  label,
  register,
  onInput,
  onKey,
  onBlur,
}: {
  pid: string;
  text: string;
  label: string;
  register: (el: HTMLElement | null) => void;
  onInput: (pid: string, el: HTMLElement) => void;
  onKey: (e: KeyboardEvent<HTMLElement>, pid: string) => void;
  onBlur: () => void;
}) {
  const [initial] = useState(text);
  return (
    <p
      ref={register}
      data-su-pid={pid}
      data-su-block={pid}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      role="textbox"
      aria-multiline="true"
      aria-label={label}
      spellCheck
      onInput={(e) => onInput(pid, e.currentTarget)}
      onKeyDown={(e) => onKey(e, pid)}
      onBlur={onBlur}
      className="min-h-[1.7em] whitespace-pre-wrap rounded-[4px] text-[15.5px] leading-[1.7] text-pretty outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring/40"
    >
      {initial}
    </p>
  );
}, (a, b) => a.pid === b.pid && a.label === b.label);

function SessionParagraph({ pid, session, parts, onDecide }: { pid: string; session: Session; parts: ReturnType<typeof toHunks>; onDecide: (h: Hunk, d: "keep" | "drop") => void }) {
  const review = session.status === "review";
  return (
    <p data-su-block={pid} aria-busy={session.status === "streaming" || undefined} className="whitespace-pre-wrap text-[15.5px] leading-[1.7] text-pretty">
      <span>{session.before}</span>
      {parts.map((p, k) => {
        if (!isHunk(p)) {
          if (p.kind === "pending") return <span key={k} className="text-muted-foreground/60">{p.text}</span>;
          return <span key={k}>{p.text}</span>;
        }
        const d = session.decided[p.id];
        const name = p.del.trim() && p.ins.trim() ? `Change \u201c${p.del.trim()}\u201d to \u201c${p.ins.trim()}\u201d` : p.del.trim() ? `Remove \u201c${p.del.trim()}\u201d` : `Add \u201c${p.ins.trim()}\u201d`;
        if (d)
          return (
            <span key={`h${p.id}`} className={cn("rounded-[3px] animate-[su-ai-inline-edit-settle_500ms_ease-out] motion-reduce:animate-none", d === "keep" ? "[--su-settle:color-mix(in_srgb,var(--color-emerald-500)_28%,transparent)]" : "[--su-settle:color-mix(in_srgb,var(--foreground)_10%,transparent)]")}>
              {d === "keep" ? p.ins : p.del}
            </span>
          );
        const body = (
          <>
            {p.del && (
              <del className="rounded-[3px] bg-red-500/10 text-red-800 decoration-red-700/70 dark:text-red-300">
                <span className="sr-only">Removed: </span>
                {p.del}
              </del>
            )}
            {p.ins && (
              <ins key={p.ins.length} className="rounded-[3px] bg-emerald-500/12 text-emerald-800 no-underline animate-[su-ai-inline-edit-develop_260ms_ease-out] motion-reduce:animate-none dark:text-emerald-300">
                <span className="sr-only">Added: </span>
                {p.ins}
              </ins>
            )}
          </>
        );
        if (!review) return <span key={`h${p.id}`}>{body}</span>;
        return (
          <span
            key={`h${p.id}`}
            role="group"
            tabIndex={0}
            data-su-hunk={p.id}
            aria-label={`${name}. Enter keeps it, Backspace drops it.`}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.metaKey && !e.ctrlKey) {
                e.preventDefault();
                onDecide(p, "keep");
              } else if (e.key === "Backspace" || e.key === "Delete") {
                e.preventDefault();
                onDecide(p, "drop");
              }
            }}
            className="group/h relative rounded-[4px] outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
          >
            {body}
            <span className="pointer-events-none absolute -top-8 left-0 z-10 inline-flex items-center gap-0.5 rounded-[8px] bg-popover p-0.5 opacity-0 shadow-[0_0_0_1px_var(--border),0_6px_16px_-8px_rgb(0_0_0/0.35)] transition-opacity duration-150 group-hover/h:pointer-events-auto group-hover/h:opacity-100 group-focus-visible/h:pointer-events-auto group-focus-visible/h:opacity-100 motion-reduce:transition-none">
              <button type="button" tabIndex={-1} aria-label="Keep" onClick={() => onDecide(p, "keep")} className="inline-flex size-6 items-center justify-center rounded-[6px] text-emerald-700 hover:bg-muted dark:text-emerald-400">
                <Check aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
              </button>
              <button type="button" tabIndex={-1} aria-label="Drop" onClick={() => onDecide(p, "drop")} className="inline-flex size-6 items-center justify-center rounded-[6px] text-muted-foreground hover:bg-muted">
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </span>
          </span>
        );
      })}
      <span>{session.after}</span>
    </p>
  );
}

export default AiInlineEdit;
