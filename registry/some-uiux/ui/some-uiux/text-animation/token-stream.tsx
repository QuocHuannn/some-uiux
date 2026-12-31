"use client";
/** @registry name="token-stream" type="ui" title="Token stream" description="Text arriving token by token, like a model's reply; or follow a real stream. The newest words are warm and cool as the next ones land, and the caret glides along." */

// The words, their wash and the gliding caret are adapted from knowns-dev/knowns-ui (MIT, Copyright (c) 2026 Knowns Lab)
// registry/knowns/ui/knowns/text-animation/token-stream.tsx at d30e80d.
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { EASE as CURVE, MOTION } from "@/lib/some-uiux/motion-utils";
import { EASE, hash01, TextShell, useLive, useStep } from "./text-core";

export interface TokenStreamProps {
  text: string;
  /**
   * true (default): the component plays the text out token by token.
   * false: you stream `text` yourself (append as chunks arrive); new words arrive as below, and the caret and
   * the warm words show while `streaming`.
   */
  simulate?: boolean;
  /** With simulate=false: the reply is still arriving (shows the caret). */
  streaming?: boolean;
  /** Tokens per second when simulating. Default 32. */
  speed?: number;
  /** Ms before starting when simulating. Default 300. */
  delay?: number;
  /** Replay after this many ms once done (simulate only). */
  loop?: number;
  /** Show a caret while tokens arrive. Default true. */
  caret?: boolean;
  /**
   * The newest words sit on a wash that cools as the next ones land. Default true. It is mixed from the text's own
   * colour; set `--su-tok-tint` for another. Turn it off where the text already sits on a highlight.
   */
  trail?: boolean;
  onDone?: () => void;
  /** Start with the whole text already shown (the finished state), then replay on `loop`. For posters and previews. */
  startComplete?: boolean;
  paused?: boolean;
  className?: string;
}

/**
 * Split text into LLM-like tokens: a word keeps its leading space, long words break into 3–4 character
 * pieces. Joining the tokens gives the text back exactly.
 */
export function tokenize(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\s*\S+|\s+/g)) {
    const chunk = m[0];
    const lead = chunk.match(/^\s*/)![0];
    const word = chunk.slice(lead.length);
    if (word.length <= 6) {
      out.push(chunk);
      continue;
    }
    let i = 0;
    let first = true;
    while (i < word.length) {
      const len = first ? 4 : i % 2 ? 3 : 4;
      out.push((first ? lead : "") + word.slice(i, i + len));
      i += len;
      first = false;
    }
  }
  return out;
}

/** How many tokens of `next` are already shown, given `shown` tokens of `prev` were visible. */
export function keptTokens(prev: string, next: string, shown: number): number {
  const p = tokenize(prev).slice(0, shown).join("");
  return next.startsWith(p) ? tokenize(p).length : 0;
}

/** Scripts written without spaces: a run of them is many words. */
const DENSE = "\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Thai}\\p{Script=Lao}\\p{Script=Khmer}\\p{Script=Myanmar}";
const HAS_DENSE = new RegExp(`[${DENSE}]`, "u");
const PIECES = new RegExp(`[${DENSE}]{1,2}[\\p{M}\\p{P}]*|[^${DENSE}]+`, "gu");
/** A word no line can break inside: only such a word may be a box of its own, so it wraps the same once it settles. */
const SOLID = /^[\p{P}\p{S}]*[\p{L}\p{M}\p{N}]+(?:['’.,][\p{L}\p{M}\p{N}]+)*[\p{P}\p{S}]*$/u;
const BREAKS_INSIDE = new RegExp(`[${DENSE}\\p{Script=Hangul}]`, "u");

interface StreamWord {
  /** The space before it. */
  lead: string;
  text: string;
  /** Where its first letter is in the text. */
  at: number;
}

/**
 * The words of `text` from `from` up to `to`: what warms and cools as one is a word, or up to two characters where a
 * script has no spaces. Text that grows at the end never changes the words before its last one.
 */
function streamWords(text: string, from: number, to: number): StreamWord[] {
  const out: StreamWord[] = [];
  for (const m of text.slice(from, to).matchAll(/(\s*)(\S+)|\s+$/g)) {
    const lead = m[2] === undefined ? m[0] : (m[1] ?? "");
    const body = m[2] ?? "";
    let at = from + m.index + lead.length;
    const pieces = HAS_DENSE.test(body) ? (body.match(PIECES) ?? [body]) : [body];
    pieces.forEach((piece, i) => {
      out.push({ lead: i ? "" : lead, text: piece, at });
      at += piece.length;
    });
  }
  return out;
}

/** The newest words are elements, never fewer than this and at most twice as many; the ones before are plain text, so a long reply costs no more per token than a short one. */
const LIVE = 24;

/** How many of the newest words are warm. */
const WARM = 4;
/** After the last word: how long until its rise and the wash are over, and the text is plain text again. */
const SETTLE = 700;

/* The warmth is one wash, not a box per word: each word runs from the heat of the one before it (--sutx-a) to its own
   (--sutx-b), spaces included, so it fades out behind the caret and wraps with the text. Registered, so it can ease.
   The newest word's wash runs on under the caret and ends round at its edge, so the two are one shape; the room it takes
   there is given back by the margin. Dark ink on white shows more than light ink on black, so light is weaker. */
const CSS = `
@property --sutx-a { syntax: "<percentage>"; inherits: false; initial-value: 0%; }
@property --sutx-b { syntax: "<percentage>"; inherits: false; initial-value: 0%; }
@keyframes sutx-word { from { opacity: 0; transform: translateY(.3em) } }
@keyframes sutx-warm { from { --sutx-a: 0%; --sutx-b: 0% } }
[data-su-text="token-stream"] [data-wash] { padding-block: .12em; background-image: linear-gradient(to right, color-mix(in srgb, var(--su-tok-tint, currentColor) var(--sutx-a), transparent), color-mix(in srgb, var(--su-tok-tint, currentColor) var(--sutx-b), transparent)); transition: --sutx-a var(--su-dur-slow, 280ms) ${EASE}, --sutx-b var(--su-dur-slow, 280ms) ${EASE}; animation: sutx-warm var(--su-dur, 180ms) ${EASE} backwards; }
[data-su-text="token-stream"] [data-wash]:dir(rtl) { background-image: linear-gradient(to left, color-mix(in srgb, var(--su-tok-tint, currentColor) var(--sutx-a), transparent), color-mix(in srgb, var(--su-tok-tint, currentColor) var(--sutx-b), transparent)); }
[data-su-text="token-stream"] { --sutx-top: 11%; }
.dark [data-su-text="token-stream"] { --sutx-top: 16%; }
[data-su-text="token-stream"] [data-heat="0"] { --sutx-a: calc(var(--sutx-top) * .62); --sutx-b: var(--sutx-top); --sutx-end: calc(.06em + max(.08em, 2px)); padding-inline-end: var(--sutx-end); margin-inline-end: calc(var(--sutx-end) * -1); border-start-end-radius: .2em; border-end-end-radius: .2em; }
[data-su-text="token-stream"] [data-heat="1"] { --sutx-a: calc(var(--sutx-top) * .3); --sutx-b: calc(var(--sutx-top) * .62); }
[data-su-text="token-stream"] [data-heat="2"] { --sutx-a: calc(var(--sutx-top) * .12); --sutx-b: calc(var(--sutx-top) * .3); }
[data-su-text="token-stream"] [data-heat="3"] { --sutx-b: calc(var(--sutx-top) * .12); }
[data-su-text="token-stream"] [data-word="solid"] { display: inline-block; white-space: nowrap; }
[data-su-text="token-stream"] [data-in] { animation: sutx-word var(--su-dur-slow, 280ms) ${EASE} backwards; }
`;

/** One live word. Letters that join it later fade in on their own; the ones already there never replay. */
const Word = memo(function Word({ lead, text, solo, heat, delay }: { lead: string; text: string; solo: boolean; heat?: number; delay: number }) {
  // How late it came, kept from the first render: a later one must not restart it.
  const [wait] = useState(delay);
  const [parts, setParts] = useState([text]);
  const had = parts.join("");
  if (had !== text) setParts(text.startsWith(had) ? [...parts, text.slice(had.length)] : [text]);
  const solid = solo && text.length <= 24 && SOLID.test(text) && !BREAKS_INSIDE.test(text);
  const late = wait ? { animationDelay: `${wait}ms` } : undefined;
  return (
    <span data-wash="" data-heat={heat} style={late}>
      {lead}
      <span data-word={solid ? "solid" : "open"} data-in="" style={late}>
        {parts.map((p, i) => (i ? <span key={i} data-in="">{p}</span> : p))}
      </span>
    </span>
  );
});

/**
 * The caret takes no room in the line, so it never wraps by itself or moves the text when it goes. It glides forward
 * along a line and simply starts the next one: it never flies back across the text.
 */
function GlideCaret() {
  const seat = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const run = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    const el = bar.current;
    if (!seat.current || !el || typeof el.animate !== "function") return;
    const forward = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    const now = { x: seat.current.offsetLeft, y: seat.current.offsetTop };
    const was = last.current;
    last.current = now;
    if (!was || (was.x === now.x && was.y === now.y)) return;
    // Where it is drawn right now, mid-glide or not.
    const drawn = run.current?.playState === "running" ? new DOMMatrixReadOnly(getComputedStyle(el).transform).m41 : 0;
    run.current?.cancel();
    // Another line, or a text that starts over: it is simply there.
    if (Math.abs(was.y - now.y) > 2 || (now.x - was.x) * forward < 0) return;
    run.current = el.animate([{ transform: `translateX(${was.x + drawn - now.x}px)` }, { transform: "none" }], { duration: MOTION.base, easing: CURVE.out });
    run.current.finished?.catch(() => {});
  });
  useEffect(() => () => run.current?.cancel(), []);
  return (
    <span ref={seat} data-caret="" className="relative inline-block h-[1.05em] w-0 translate-y-[.16em] align-baseline">
      <span ref={bar} className="absolute inset-y-0 start-[.06em] w-[.08em] min-w-[2px] rounded-full bg-current opacity-70" />
    </span>
  );
}

/**
 * Text arriving token by token, like a model's reply. Plays itself, or follows a real stream
 * (simulate={false}). A new word rises into place on a wash that cools as the next words land, not with time: when
 * the stream waits, the last words stay warm and show where it stopped. Screen readers get the whole text; reduced motion shows it at once.
 * Pauses offscreen and in hidden tabs.
 */
export function TokenStream({ text, simulate = true, streaming, speed = 32, delay = 300, loop, caret = true, trail = true, onDone, startComplete, paused, className }: TokenStreamProps) {
  const root = useRef<HTMLSpanElement>(null);
  const { live, reduced } = useLive(root, paused);
  // A real stream has no use for tokens: all of its text is out.
  const tokens = useMemo(() => (simulate ? tokenize(text) : []), [simulate, text]);
  const [n, setN] = useState(simulate && !startComplete ? 0 : Infinity);
  const [cycle, setCycle] = useState(0);
  const ends = useMemo(() => {
    const out: number[] = [];
    for (const t of tokens) out.push((out.at(-1) ?? 0) + t.length);
    return out;
  }, [tokens]);
  // The text before the last cut is plain, one run up to each cut. A text that is there from the start does not play.
  const [cuts, setCuts] = useState<readonly number[]>(() => ((simulate ? startComplete : !streaming) ? [text.length] : []));

  // Keep what is already shown when the text grows (a stream) or restart when it changes.
  // Adjusted during render, so the new text never paints with the old count.
  const [prevText, setPrevText] = useState(text);
  if (prevText !== text) {
    setPrevText(text);
    const kept = simulate ? keptTokens(prevText, text, n) : text.startsWith(prevText) ? Infinity : 0;
    setN(simulate ? kept : Infinity);
    if (!kept) setCuts(simulate ? [] : [text.length]);
  } else if (!simulate && n !== Infinity) setN(Infinity);

  const done = n >= tokens.length;
  const doneRef = useRef(onDone);
  useLayoutEffect(() => {
    doneRef.current = onDone;
  });
  useEffect(() => {
    if (simulate && done && tokens.length) doneRef.current?.();
  }, [simulate, done, tokens.length, cycle]);

  // Each token waits about 1/speed, with a little jitter and a longer beat after punctuation.
  const base = 1000 / Math.max(1, speed);
  const prevTok = tokens[n - 1] ?? "";
  const wait = n === 0 ? delay : base * (0.55 + hash01(n, cycle) * 0.9) * (/[.!?:]$/.test(prevTok) ? 4 : /,$/.test(prevTok) ? 2 : 1);
  useStep(live && simulate, done ? (loop !== undefined ? loop : null) : wait, () => {
    if (done) {
      setN(0);
      setCuts([]);
      setCycle((c) => c + 1);
    } else {
      // Sometimes two tokens land in one frame, like a real stream.
      setN((k) => Math.min(tokens.length, k + (hash01(k, 7) > 0.8 ? 2 : 1)));
    }
  }, `${n}:${cycle}`);

  const showCaret = caret && !reduced && (simulate ? !done : !!streaming);
  const writing = !reduced && (simulate ? n > 0 && !done : !!streaming);

  // The letters out so far, never half of a surrogate pair.
  let out = reduced || done ? text.length : n ? (ends[n - 1] ?? 0) : 0;
  if (/[\udc00-\udfff]/.test(text[out] ?? "") || (out === text.length && /[\ud800-\udbff]/.test(text[out - 1] ?? ""))) out--;
  const flat = reduced ? out : Math.min(cuts.at(-1) ?? 0, out);
  // The word being written is read to its end, so it knows from its first letters how it will wrap.
  const wordEnd = useMemo(() => {
    const rest = text.slice(out).search(/\s/);
    return rest < 0 ? text.length : out + rest;
  }, [text, out]);
  const words = useMemo(() => (flat < out ? streamWords(text, flat, wordEnd) : []), [text, flat, out, wordEnd]);
  let last = words.length - 1;
  while (last >= 0 && words[last]!.at - (words[last]!.text ? 0 : 1) >= out) last--;
  // Trailing space is not a word: the newest real one stays the warmest.
  const tip = words[last]?.text ? last : last - 1;
  // Words that land together come in one after another, within 160ms.
  const lastAt = words[last]?.at ?? -1;
  const [batch, setBatch] = useState({ last: lastAt, after: -1 });
  if (batch.last !== lastAt) setBatch({ last: lastAt, after: lastAt > batch.last ? batch.last : -1 });
  const first = words.findIndex((w) => w.at > batch.after);
  const step = Math.min(24, 160 / Math.max(1, last - first + 1));

  // Turning words into plain text takes their elements away, and a selection in them with it: that waits until nothing
  // in here is selected.
  const held = useSelected(root, writing || flat < out);
  if (!held && last + 1 > LIVE * 2) {
    const w = words[last + 1 - LIVE]!;
    setCuts([...cuts, w.at - w.lead.length]);
  }
  // Written out and at rest, it is one run of text: a line through it, a selection and a copy see no word boxes.
  useEffect(() => {
    if (writing || held || flat >= out) return;
    const t = setTimeout(() => setCuts([out]), SETTLE);
    return () => clearTimeout(t);
  }, [writing, held, flat, out]);

  const runs = reduced ? [out] : cuts;
  return (
    <TextShell kind="token-stream" label={text} live={live} css={CSS} rootRef={root} className={className}>
      <span className="whitespace-pre-wrap">
        {runs.map((end, i) => (
          <span key={`${cycle}-run-${i}`} data-still="">
            {text.slice(runs[i - 1] ?? 0, Math.min(end, out))}
          </span>
        ))}
        {words.slice(0, last + 1).map((w, i) => {
          const age = tip - i;
          // Space on both sides: not a piece of a longer run.
          const solo = (!w.at || w.lead !== "") && words[i + 1]?.lead !== "";
          return <Word key={`${cycle}-${w.at}`} lead={w.lead} text={i === last ? w.text.slice(0, out - w.at) : w.text} solo={solo} heat={trail && writing && age >= 0 && age < WARM ? age : undefined} delay={Math.round(Math.max(0, i - first) * step)} />;
        })}
        {showCaret && <GlideCaret key={cycle} />}
      </span>
    </TextShell>
  );
}

/** Whether some of `root` is selected. It only listens while `on`. */
function useSelected(root: RefObject<HTMLElement | null>, on: boolean): boolean {
  const [selected, setSelected] = useState(false);
  useEffect(() => {
    if (!on) return;
    const read = () => {
      const s = document.getSelection();
      setSelected(!!s && !s.isCollapsed && !!root.current && s.containsNode(root.current, true));
    };
    read();
    document.addEventListener("selectionchange", read);
    return () => document.removeEventListener("selectionchange", read);
  }, [root, on]);
  return selected;
}

export default TokenStream;
