"use client";
/** @registry name="sentence-confirm" type="ui" title="Sentence Confirm" description="A confirmation that asks in one large sentence. Hold the button and the sentence is erased letter by letter; let go and it is written back. A short press does the erasing for you, and a second press stops it. Pointing at the other button rewrites the verb to what that button does. As a dialog or in place, with saving and failure." */
/* Adapted from aashutoshgupta15/odd.pixels (MIT, Copyright (c) 2026 Aashutosh Gupta) components/ui/sentence-dialog.tsx at f353814.
   Rewritten for some-uiux: on the kit's dialog; the sentence is laid out as text, so it wraps and any length works; a
   press that needs no holding; the promise of the deletion, and a sentence that comes back when it fails. */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { cn, layoutScale } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { Dialog } from "../dialog";

export interface SentenceConfirmLabels {
  /** The question as one sentence, for screen readers and as the shape of the big one. Default "Delete it?". */
  question: (verb: string, object: string) => string;
  /** Under the question, how the button works. */
  hint: (verb: string) => string;
  /** The button while the sentence erases itself. Default "Stop". */
  stop: string;
  /** Beside it. Default "Press again to stop." */
  running: string;
  /** Said after it was stopped or let go too early. Default "Stopped. Nothing has changed." */
  stopped: string;
  /** What the verb turns into while the promise is open. Default "Working…". */
  working: string;
  /** The button once it is done. Default "Close". */
  close: string;
  /** When `onConfirm` failed without a message of its own. */
  failed: string;
}
const LABELS: SentenceConfirmLabels = {
  question: (verb, object) => `${verb} ${object}?`,
  hint: (verb) => `Hold ${verb}, or press it once and watch it go.`,
  stop: "Stop",
  running: "Press again to stop.",
  stopped: "Stopped. Nothing has changed.",
  working: "Working…",
  close: "Close",
  failed: "That did not work. Nothing has changed.",
};

export interface SentenceConfirmBaseProps {
  /** The verb, also on the button: "Delete". */
  verb: string;
  /** What it is about: "lantern-api", "the last three photos". */
  object: string;
  /** The harmless verb, also on its button: "Keep". */
  keep?: string;
  /** What the verb turns into at the end: "Deleted". */
  done: string;
  /** What goes with it, and what does not. */
  description?: ReactNode;
  /** How long to hold, in ms. A single press takes twice as long, so there is time to stop it. 0: one press does it at once. Default 1200. */
  holdMs?: number;
  /** "danger" (default) or "primary" for something that is not a loss. */
  tone?: "danger" | "primary";
  /** Runs when the sentence is gone. Return a promise: the sentence waits, and writes itself back if it rejects. */
  onConfirm?: () => void | Promise<unknown>;
  labels?: Partial<SentenceConfirmLabels>;
}

type Phase = "ask" | "erasing" | "working" | "done";
/** A press shorter than this is a press and not a hold. */
const TAP = 280;

const graphemes = (text: string): string[] => (typeof Intl !== "undefined" && "Segmenter" in Intl ? [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(text)].map((s) => s.segment) : [...text]);
/** Letters of these scripts join: a word of them comes and goes in one piece. */
const JOINED = /[\p{Script=Arabic}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Khmer}\p{Script=Myanmar}]/u;
/** A word as letters, each with its place in the whole. */
type Word = { text: string; at: number }[];
function wordsOf(text: string, at = 0): Word[] {
  if (!text) return [];
  return text.split(/(?<=\s)/).map((word) => (JOINED.test(word) ? [word] : graphemes(word)).map((one) => ({ text: one, at: at++ })));
}

interface Core extends SentenceConfirmBaseProps {
  /** Nothing of it is on the screen: hold nothing, time nothing. */
  off?: boolean;
  /** The button after it is done. */
  onClose?: () => void;
  /** The work begins (true), or it has failed (false). */
  onWork?: (on: boolean) => void;
  onDone?: () => void;
}

/** The sentence, what is typed next, and the two buttons. */
function useSentence({ verb, object, keep = "Keep", done, holdMs = 1200, tone = "danger", onConfirm, labels, off = false, onDone, onClose, onWork }: Core) {
  const t = { ...LABELS, ...labels };
  const [phase, setPhase] = useState<Phase>("ask");
  const [mode, setMode] = useState<"hold" | "run">("hold");
  const [pointed, setPointed] = useState<"yes" | "no" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  // What stands before and behind the verb, as the locale's sentence has it: whatever `question` puts around the two.
  const whole = t.question("\u0001", "\u0002");
  const [lead = "", rest = ""] = (whole.split("\u0001").length === 2 ? whole.split("\u0001") : ["", ` ${whole}`]).map((s) => s.split("\u0002").join(object));
  // The verb has a line of its own when it comes first: rewriting it then never moves the rest.
  const split = !lead && /^\s/.test(rest);
  const tail = split ? rest.trimStart() : rest;
  // Erased from the end: first what is behind the verb, then what is before it. The verb itself stays, it has a last word.
  const [front, back, total] = useMemo(() => {
    const front = wordsOf(lead);
    const n = front.flat().length;
    const back = wordsOf(tail, n);
    return [front, back, n + back.flat().length];
  }, [lead, tail]);
  const [typed, setTyped] = useState(verb);
  const [left, setLeft] = useState(total);

  // Another question: start over.
  const ask = `${verb}\u0000${lead}\u0000${tail}`;
  const [asked, setAsked] = useState(ask);
  if (asked !== ask) {
    setAsked(ask);
    setPhase("ask");
    setTyped(verb);
    setLeft(total);
    setError(null);
    setSaid("");
  }

  const goal = phase === "done" ? `${done}.` : phase === "working" ? t.working : phase === "ask" && pointed === "no" ? keep : verb;
  const live = useRef({ phase, typed, left, goal, total, round: 0 });
  // And the work for the one before it no longer has a say here.
  useLayoutEffect(() => {
    live.current.round++;
  }, [asked]);
  useLayoutEffect(() => {
    Object.assign(live.current, { phase, typed, left, goal, total });
  });
  const act = useRef({ onConfirm, onDone, onWork });
  useLayoutEffect(() => {
    act.current = { onConfirm, onDone, onWork };
  });

  const fire = async () => {
    const L = live.current;
    // Once, however many presses come at the same moment.
    if (L.phase === "working" || L.phase === "done") return;
    const round = ++L.round;
    L.phase = "working";
    setError(null);
    setSaid("");
    act.current.onWork?.(true);
    let bare = L.left === 0;
    try {
      const out = act.current.onConfirm?.();
      if (out && typeof out.then === "function") {
        setPhase("working");
        bare = true;
        await out;
      }
      if (round !== live.current.round) return;
      setPhase("done");
      act.current.onDone?.();
    } catch (e) {
      if (round !== live.current.round) return;
      L.phase = "ask";
      setPhase("ask");
      if (bare) setLeft((L.left = 0));
      act.current.onWork?.(false);
      setError(e instanceof Error && e.message ? e.message : t.failed);
    }
  };

  // Writes and erases, one letter after the other, until the sentence says what it should.
  useEffect(() => {
    if (off) return;
    let raf = 0;
    let last = 0;
    let budget = 0;
    const calm = prefersReducedMotion();
    // It goes on from the letters that are left, but never takes less than half its time: a press while the sentence is
    // still coming back is not over before it is seen.
    const begun = 1 - live.current.left / Math.max(1, live.current.total);
    const long = Math.max(1, (mode === "hold" ? holdMs : holdMs * 2) * Math.max(0.5, 1 - begun));
    let run = 0;
    const frame = (at: number) => {
      raf = 0;
      const L = live.current;
      const dt = last ? Math.min(100, at - last) : 16;
      last = at;
      if (L.typed !== L.goal) {
        budget += dt;
        let now = graphemes(L.typed);
        const want = graphemes(L.goal);
        while ((budget >= 24 || calm) && now.join("") !== L.goal) {
          budget -= 24;
          const same = now.every((c, i) => c === want[i]);
          now = same ? want.slice(0, now.length + 1) : now.slice(0, -1);
        }
        L.typed = now.join("");
        setTyped(L.typed);
      } else if (L.phase === "erasing") {
        run = Math.min(1, run + dt / long);
        const now = Math.ceil(L.total * (1 - begun) * (1 - run) - 1e-6);
        if (now !== L.left) setLeft((L.left = now));
        if (run >= 1) return void fire();
      } else if (L.phase === "ask" && L.left < L.total) {
        budget += dt;
        const pace = Math.min(26, 420 / L.total);
        while ((budget >= pace || calm) && L.left < L.total) {
          budget -= pace;
          L.left++;
        }
        setLeft(L.left);
      } else return;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [goal, phase, mode, total, off, asked, holdMs]); // eslint-disable-line react-hooks/exhaustive-deps

  // The first focus is given, not chosen: only a Tab makes the sentence follow it.
  const tabbed = useRef(false);
  useEffect(() => {
    if (off) return;
    const watch = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Tab") tabbed.current = true;
    };
    window.addEventListener("keydown", watch, true);
    return () => window.removeEventListener("keydown", watch, true);
  }, [off]);

  /* The press. One finger, one pointer or one key at a time. */
  const press = useRef<{ at: number; key?: string; pointer?: number; stop: boolean } | null>(null);
  const handled = useRef(false);
  const pressed = useRef(false);
  const start = (how: "hold" | "run") => {
    live.current.phase = "erasing";
    setError(null);
    setSaid(how === "run" ? `${t.working} ${t.running}` : "");
    setMode(how);
    setPhase("erasing");
  };
  const halt = () => {
    if (live.current.phase !== "erasing") return;
    live.current.phase = "ask";
    setPhase("ask");
    setSaid(t.stopped);
  };
  const down = (by: { key?: string; pointer?: number }) => {
    if (press.current || off) return;
    const stop = live.current.phase === "erasing";
    press.current = { at: performance.now(), stop, ...by };
    if (stop) return halt();
    if (live.current.phase === "ask") start("hold");
  };
  const up = (by: { key?: string; pointer?: number }, kept: boolean) => {
    const p = press.current;
    if (!p || p.key !== by.key || p.pointer !== by.pointer) return;
    press.current = null;
    if (p.stop || live.current.phase !== "erasing") return;
    if (kept && performance.now() - p.at < TAP) start("run");
    else halt();
  };
  const drop = useRef(() => {});
  useEffect(() => {
    drop.current = () => {
      press.current = null;
      if (live.current.phase === "erasing") halt();
    };
  });
  useEffect(() => {
    const away = () => drop.current();
    // A phone that is locked or another tab: it must not go on by itself when somebody comes back.
    const hide = () => document.hidden && away();
    window.addEventListener("blur", away);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("blur", away);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  useEffect(() => {
    if (!off) return;
    drop.current();
    live.current.round++;
  }, [off]);
  useEffect(() => {
    const L = live.current;
    return () => void L.round++;
  }, []);

  const busy = phase === "working";
  const over = phase === "done";
  const yesProps = {
    variant: tone === "danger" && !over ? ("destructive" as const) : ("primary" as const),
    size: "lg" as const,
    loading: busy,
    className: "min-w-24 touch-manipulation select-none [-webkit-touch-callout:none] max-sm:flex-1",
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      handled.current = false;
      if (e.button !== 0 || busy || over || holdMs <= 0) return;
      handled.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      down({ pointer: e.pointerId });
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      up({ pointer: e.pointerId }, e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom);
    },
    // Safari takes the focus away from a pressed button: that is not leaving it, and it gets it back.
    onMouseDown: (e: MouseEvent<HTMLButtonElement>) => {
      if (off) return;
      const button = e.currentTarget;
      pressed.current = true;
      setTimeout(() => {
        pressed.current = false;
        if (document.activeElement !== button) button.focus({ preventScroll: true });
      }, 0);
    },
    onPointerCancel: (e: PointerEvent<HTMLButtonElement>) => up({ pointer: e.pointerId }, false),
    onLostPointerCapture: (e: PointerEvent<HTMLButtonElement>) => up({ pointer: e.pointerId }, false),
    onContextMenu: (e: MouseEvent) => press.current?.pointer !== undefined && e.preventDefault(),
    onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      // Still held from before it was done: that is not a press on Close.
      if (e.repeat) return e.preventDefault();
      if (busy || over || holdMs <= 0) return;
      // Or the browser presses the button once more on its own.
      e.preventDefault();
      down({ key: e.key });
    },
    onKeyUp: (e: KeyboardEvent<HTMLButtonElement>) => {
      if ((e.key === "Enter" || e.key === " ") && press.current) {
        e.preventDefault();
        up({ key: e.key }, true);
      }
    },
    // A screen reader, a switch or a voice sends only a click: the same as one short press.
    onClick: (e: MouseEvent) => {
      const mine = handled.current && e.detail > 0;
      handled.current = false;
      if (mine || busy || off) return;
      if (over) return onClose?.();
      if (holdMs <= 0) return void fire();
      if (live.current.phase === "erasing") halt();
      else start("run");
    },
    onPointerEnter: (e: PointerEvent) => e.pointerType !== "touch" && setPointed("yes"),
    onPointerLeave: () => setPointed(null),
    onFocus: (e: { currentTarget: HTMLElement }) => tabbed.current && e.currentTarget.matches(":focus-visible") && setPointed("yes"),
    onBlur: () => {
      if (pressed.current) return;
      setPointed(null);
      drop.current();
    },
  };
  const noProps = {
    variant: "secondary" as const,
    size: "lg" as const,
    disabled: busy,
    className: "min-w-24 max-sm:flex-1",
    onPointerEnter: (e: PointerEvent) => e.pointerType !== "touch" && setPointed("no"),
    onPointerLeave: () => setPointed(null),
    onFocus: (e: { currentTarget: HTMLElement }) => tabbed.current && e.currentTarget.matches(":focus-visible") && setPointed("no"),
    onBlur: () => setPointed(null),
  };

  const running = phase === "erasing" && mode === "run";
  const hint = running ? t.running : phase === "ask" && holdMs > 0 ? t.hint(verb) : "";
  return {
    t,
    phase,
    error,
    yesProps,
    noProps,
    yesLabel: over ? t.close : running ? t.stop : verb,
    question: t.question(verb, object),
    sentence: <Sentence lead={lead} tail={tail} typed={typed} front={front} back={back} bare={busy || over} left={left} hot={tone === "danger" && (phase !== "ask" || pointed === "yes")} shiver={phase === "erasing" && left < total} split={split} atVerb={phase === "ask" && (typed !== goal || pointed === "no")} verbs={[verb, keep]} idle={phase === "ask" || phase === "working"} />,
    note: (
      <>
        <p aria-hidden={error ? undefined : "true"} role={error ? "alert" : undefined} className={cn("min-h-5 text-[13px] leading-5 text-pretty", error ? STATE_TEXT.failed : "text-muted-foreground")}>
          {error ?? hint}
        </p>
        <span role="status" className="sr-only">
          {over ? `${done}.` : busy ? t.working : said}
        </span>
      </>
    ),
    /** Read with the confirm button, so holding is never the only thing it promises. */
    hint: holdMs > 0 && phase === "ask" ? t.hint(verb) : undefined,
  };
}

/** The big sentence. Letters that are erased keep their place, so nothing around them moves. */
function Sentence({ lead, tail, typed, front, back, bare, left, hot, shiver, split, atVerb, verbs, idle }: { lead: string; tail: string; typed: string; front: Word[]; back: Word[]; bare: boolean; left: number; hot: boolean; shiver: boolean; split: boolean; atVerb: boolean; verbs: string[]; idle: boolean }) {
  const box = useRef<HTMLSpanElement>(null);
  const caret = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);
  const place = () => {
    const el = box.current;
    const c = caret.current;
    if (!el || !c) return;
    const marks = el.querySelectorAll<HTMLElement>("[data-mark]");
    let last: HTMLElement | null = el.querySelector("[data-verb]");
    if (!atVerb) for (const m of marks) if (!m.hasAttribute("data-gone")) last = m;
    if (!last) return;
    const s = layoutScale(el);
    const R = el.getBoundingClientRect();
    // offset* does not see the letter's own shrinking and growing.
    const rects = last.dataset.mark === undefined ? last.getClientRects() : null;
    const r = rects ? rects[rects.length - 1] : null;
    const rtl = getComputedStyle(el).direction === "rtl";
    const end = r ? (rtl ? r.left : r.right) : 0;
    const x = r ? (end - R.left) / s.x : last.offsetLeft + (rtl ? 0 : last.offsetWidth);
    const y = r ? (r.top - R.top + r.height / 2) / s.y : last.offsetTop + last.offsetHeight / 2;
    c.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    if (placed.current) return;
    // The first place is not a move.
    placed.current = true;
    c.style.visibility = "visible";
    c.style.transition = "none";
    void c.offsetWidth;
    c.style.transition = "";
  };
  const again = useRef(place);
  useLayoutEffect(() => {
    again.current = place;
    place();
  });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => again.current());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const long = Math.max(...verbs.map((v) => v.length)) + lead.length + tail.length;
  const letters = (words: Word[]) =>
    words.map((word, w) => (
      <span key={w} className={word.length <= 15 ? "inline-block whitespace-pre" : "whitespace-pre-wrap"}>
        {word.map((one) => {
          const gone = one.at >= left;
          const near = shiver && !gone && one.at >= left - 7;
          return (
            <span key={one.at} data-mark="" data-gone={gone || undefined} className={cn("inline-block origin-[0%_70%] whitespace-pre transition-[transform,opacity] duration-[110ms] ease-(--su-ease-out) motion-reduce:transition-none", gone && "scale-x-[0.2] scale-y-[1.15] opacity-0")}>
              <span className={cn("inline-block whitespace-pre", near && "animate-[su-sentence-shiver_140ms_linear_infinite] motion-reduce:animate-none")} style={near ? { animationDelay: `${-((one.at * 37) % 140)}ms` } : undefined}>
                {one.text}
              </span>
            </span>
          );
        })}
      </span>
    ));
  return (
    <span aria-hidden="true" dir="auto" className={cn("grid min-w-0 text-start font-semibold tracking-[-0.035em] select-none", long <= 34 ? "text-[32px] leading-[1.14] sm:text-[38px]" : long <= 70 ? "text-[25px] leading-[1.18] sm:text-[28px]" : "text-[19px] leading-[1.28]")}>
      {/* Holds the room of both sentences, so the dialog keeps its size whatever is written. */}
      {verbs.map((v, i) => (
        <span key={i} className="invisible col-start-1 row-start-1 min-w-0 [overflow-wrap:anywhere]">
          {lead}
          <span className={split ? "block" : undefined}>{v}</span>
          {tail}
        </span>
      ))}
      <span ref={box} className="relative col-start-1 row-start-1 min-w-0 [overflow-wrap:anywhere]">
        {!bare && letters(front)}
        <span className={split ? "block" : undefined}>
          <span data-verb="" className={cn("transition-colors duration-(--su-dur) motion-reduce:transition-none", hot && "text-destructive")}>
            {typed || "\u200b"}
          </span>
        </span>
        {!bare && letters(back)}
        <span ref={caret} className="pointer-events-none absolute top-0 left-0 transition-transform duration-[90ms] ease-out motion-reduce:transition-none" style={{ visibility: "hidden" }}>
          <span
            key={`${typed}|${left}`}
            className={cn("absolute start-[0.05em] top-[-0.46em] block h-[0.92em] w-[0.095em] rounded-full transition-colors duration-(--su-dur)", hot ? "bg-destructive" : "bg-foreground", "forced-colors:bg-[CanvasText]", idle && "animate-[su-sentence-blink_1.1s_ease-in-out_0.5s_4] motion-reduce:animate-none")}
          />
        </span>
      </span>
    </span>
  );
}

export interface SentenceConfirmProps extends SentenceConfirmBaseProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Closes by itself this long after it is done, in ms. Null: only the button closes it. Default 1400. */
  closeAfter?: number | null;
  className?: string;
}

/** The question in a dialog, over the page. */
export function SentenceConfirm(props: SentenceConfirmProps) {
  // Each time it opens is a new question. On its way out it still says the last one, even if the page has cleared it.
  const [round, setRound] = useState(0);
  const [shown, setShown] = useState(props);
  const [was, setWas] = useState(false);
  // Nor does it change while the work is on its way: a page may clear the name as soon as the thing is gone.
  const [work, setWork] = useState(false);
  if (props.open !== was) {
    setWas(props.open);
    if (props.open) {
      setRound(round + 1);
      setWork(false);
    }
  }
  const fresh = props.open && !work;
  if (fresh && shown !== props && (shown.verb !== props.verb || shown.object !== props.object || shown.done !== props.done || shown.keep !== props.keep || shown.description !== props.description)) setShown(props);
  const { verb, object, keep, done, description } = fresh ? props : shown;
  return <Asking key={round} {...props} onWork={setWork} verb={verb} object={object} keep={keep} done={done} description={description} />;
}

function Asking({ open, onOpenChange, description, closeAfter = 1400, className, ...core }: SentenceConfirmProps & Pick<Core, "onWork">) {
  const [end, setEnd] = useState(false);
  const s = useSentence({ ...core, off: !open, onDone: () => setEnd(true), onClose: () => onOpenChange(false) });
  const close = useRef(onOpenChange);
  useEffect(() => {
    close.current = onOpenChange;
  });
  useEffect(() => {
    if (!end || !open || closeAfter === null) return;
    const timer = setTimeout(() => close.current(false), closeAfter);
    return () => clearTimeout(timer);
  }, [end, open, closeAfter]);
  const over = s.phase === "done";
  const id = useId();
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      sheet
      className={className}
      title={
        <span className="block pt-1 pe-1 font-semibold">
          <span className="sr-only">{s.question}</span>
          {s.sentence}
        </span>
      }
      description={description && <span className="mt-2 block text-[14px]">{description}</span>}
      footer={
        <div className="flex w-full justify-end gap-2">
          {!over && (
            <Button {...s.noProps} data-autofocus onClick={() => onOpenChange(false)}>
              {core.keep ?? "Keep"}
            </Button>
          )}
          <Button {...s.yesProps} aria-describedby={s.hint ? `${id}-hint` : undefined}>
            {s.yesLabel}
          </Button>
        </div>
      }
    >
      {s.note}
      <span id={`${id}-hint`} hidden>
        {s.hint}
      </span>
    </Dialog>
  );
}

export interface SentenceConfirmPanelProps extends SentenceConfirmBaseProps {
  /** Shows the harmless button. */
  onKeep?: () => void;
  /** Heading level of the question. Default 2. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

/** The same question in place, as a card on the page. */
export function SentenceConfirmPanel({ description, onKeep, headingLevel = 2, className, ...core }: SentenceConfirmPanelProps) {
  const id = useId();
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
  const heading = useRef<HTMLHeadingElement>(null);
  // The buttons go when it is done: the focus moves to what it says now.
  const root = useRef<HTMLElement>(null);
  const [end, setEnd] = useState(false);
  const s = useSentence({ ...core, onDone: () => setEnd(!!root.current?.contains(document.activeElement)) });
  const over = s.phase === "done";
  useEffect(() => {
    if (end && over) heading.current?.focus({ preventScroll: true });
  }, [end, over]);
  return (
    <section ref={root} data-slot="sentence-confirm" aria-labelledby={`${id}-q`} className={cn("w-full max-w-md rounded-2xl border bg-card p-5 text-card-foreground shadow-xs sm:p-6", className)}>
      <Heading ref={heading} id={`${id}-q`} tabIndex={-1} className="outline-none">
        <span className="sr-only">{over ? `${core.done}.` : s.question}</span>
        {s.sentence}
      </Heading>
      {description && <div className="mt-3 text-[14px] leading-relaxed text-pretty text-muted-foreground">{description}</div>}
      <div className="mt-5">{s.note}</div>
      <span id={`${id}-hint`} hidden>
        {s.hint}
      </span>
      <div className={cn("mt-3 flex gap-2", over && "invisible")}>
        <Button {...s.yesProps} aria-describedby={s.hint ? `${id}-hint` : undefined}>
          {s.yesLabel}
        </Button>
        {onKeep && (
          <Button {...s.noProps} onClick={onKeep}>
            {core.keep ?? "Keep"}
          </Button>
        )}
      </div>
    </section>
  );
}

export default SentenceConfirm;
