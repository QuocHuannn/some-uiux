"use client";
/** @registry name="type-to-delete" type="ui" title="Type to Delete" description="Confirm a deletion by typing the name of the thing. Every right letter drops out of the name and lands on the field; a wrong one shakes the letter it should have been, and deleting brings letters back up. Works with paste, input methods, accents and emoji, waits for the server, and can offer an undo." */
/* Adapted from olioDuan/delulu-ui (MIT, Copyright (c) 2026 delulu-ui) components/letter-fall.tsx at 6b1967e.
   Rewritten for some-uiux: a field you can see, that keeps exactly what was typed, so paste, input methods and autocorrect
   work; letters by grapheme, accents and long names; a small physics loop in place of a motion library; letters lie on
   each other; saving, failure and undo. */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn, layoutScale } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { prefersReducedMotion, stepSpring } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { Input } from "../input";
import { chance, heap, letters, pieces, readTyped, readable, words, type Lie } from "./type-to-delete-utils";

export interface TypeToDeleteLabels {
  /** In the empty field, and its name for screen readers. Default "Type the name to confirm". */
  field: string;
  /** Default "Delete". */
  submit: string;
  /** Default "Cancel". */
  cancel: string;
  /** Default "Undo". */
  undo: string;
  /** Under the field while a wrong letter is in it. */
  wrong: (next: string) => string;
  /** The whole name is there, and something after it. */
  extra: string;
  /** The right letter, its accent missing. */
  accent: (next: string) => string;
  /** Said once the name is complete. */
  ready: string;
  /** Default "“name” is deleted". */
  done: (name: string) => string;
  /** When `onDelete` failed without a message of its own. */
  failed: string;
}

const LABELS: TypeToDeleteLabels = {
  field: "Type the name to confirm",
  submit: "Delete",
  cancel: "Cancel",
  undo: "Undo",
  wrong: (next) => (next === " " ? "That is not it. Next comes a space." : `That is not it. Next comes “${next}”.`),
  extra: "There is more in the field than the name.",
  accent: (next) => `The accent counts: “${next}”.`,
  ready: "The name matches.",
  done: (name) => `“${name}” is deleted`,
  failed: "It could not be deleted. Nothing has changed.",
};

export interface TypeToDeleteProps {
  /** The name to type. Spaces around it are left out. */
  name: string;
  /** Default "Delete this for good?" */
  title?: ReactNode;
  /** What goes with it, and what does not. */
  description?: ReactNode;
  /** Capitals have to match too. Default false. */
  matchCase?: boolean;
  /** Return the promise of the deletion: the button waits. If it rejects, the letters stay down, its message is shown and it can be tried again. */
  onDelete?: () => void | Promise<unknown>;
  /** Offers Undo once deleted. If its promise rejects, it stays deleted. */
  onUndo?: () => void | Promise<unknown>;
  /** Shows a Cancel button. */
  onCancel?: () => void;
  /** What is already in the field. */
  defaultValue?: string;
  labels?: Partial<TypeToDeleteLabels>;
  /** Heading level of the title. Default 2. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

/** A letter in the air: where it is now, how fast, and where it should end up. */
interface Body {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  vr: number;
  state: "up" | "down" | "gone";
  wait: number;
  still: boolean;
}
const body = (): Body => ({ x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, state: "up", wait: 0, still: true });

const GRAVITY = 3400;
const HOME = { stiffness: 260, damping: 22 };
const messageOf = (e: unknown) => (e instanceof Error && e.message ? e.message : null);

/** Space between the name and the field, in px: how far the letters fall. */
const DROP = 74;

/** Time for the letters to fall out of the card before it closes, in ms. */
const CLOSE_AFTER = 340;

/** The ink of each letter, not its line box, so it lies on its own edge. */
function inkOf(el: HTMLElement, pen: CanvasRenderingContext2D | null, root: DOMRect, scale: { x: number; y: number }) {
  const r = el.getBoundingClientRect();
  const box = { left: (r.left - root.left) / scale.x, top: (r.top - root.top) / scale.y, w: r.width / scale.x, h: r.height / scale.y };
  const m = pen?.measureText(el.textContent ?? "");
  const size = parseFloat(getComputedStyle(el).fontSize) || 32;
  const up = m?.actualBoundingBoxAscent ?? size * 0.7;
  const under = m?.actualBoundingBoxDescent ?? 0;
  const rise = m?.fontBoundingBoxAscent ?? size * 0.95;
  const fall = m?.fontBoundingBoxDescent ?? size * 0.25;
  // The line box centres the font's own box; the baseline follows from that.
  const base = box.top + (box.h - rise - fall) / 2 + rise;
  return { x: box.left + box.w / 2, y: base + (under - up) / 2, w: box.w, h: Math.max(4, up + under), ox: box.w / 2, oy: base + (under - up) / 2 - box.top };
}

/** Ask for the name of a thing before deleting it, and let the name fall apart as it is typed. */
export function TypeToDelete({ name: rawName, title = "Delete this for good?", description, matchCase = false, onDelete, onUndo, onCancel, defaultValue = "", labels: words_, headingLevel = 2, className }: TypeToDeleteProps) {
  const id = useId();
  const name = readable(rawName);
  const t = { ...LABELS, ...words_ };
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
  const [text, setText] = useState(defaultValue);
  const [status, setStatus] = useState<"idle" | "deleting" | "deleted" | "undoing">("idle");
  const [error, setError] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  /** Goes up with every wrong letter, so the shake plays again. */
  const [slips, setSlips] = useState(0);
  // Another thing to delete: start over.
  const [seen, setSeen] = useState(name);
  if (seen !== name) {
    setSeen(name);
    setText("");
    setStatus("idle");
    setError(null);
    setSlips(0);
  }

  const all = useMemo(() => pieces(name), [name]);
  const total = useMemo(() => letters(name), [name]);
  const typed = readTyped(name, text, matchCase);
  const gone = status === "deleted" || status === "undoing";
  const busy = status === "deleting" || status === "undoing";
  const ready = typed.done && name !== "";
  const next = total[typed.count] ?? "";
  // While an input method builds a letter, what is in the field is not an answer yet.
  const slip = composing || gone ? null : typed.slip;
  const over = slip === "wrong" && typed.count === total.length;

  const stage = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const undo = useRef<HTMLButtonElement>(null);
  const press = useRef<HTMLButtonElement>(null);
  const doneLine = useRef<HTMLParagraphElement>(null);
  const marks = useRef<(HTMLElement | null)[]>([]);
  const bodies = useRef<Body[]>([]);
  const lies = useRef<Lie[]>([]);
  const raf = useRef(0);
  const latest = useRef({ count: typed.count, gone });

  const paint = (i: number) => {
    const el = marks.current[i];
    const b = bodies.current[i];
    if (!el || !b) return;
    el.style.transform = b.x || b.y || b.r ? `translate3d(${b.x.toFixed(2)}px,${b.y.toFixed(2)}px,0) rotate(${b.r.toFixed(2)}deg)` : "";
  };

  /** Where a letter belongs, given how much is typed. */
  const wanted = (i: number): Body["state"] => (latest.current.gone ? "gone" : (all[i]?.end ?? 0) <= latest.current.count ? "down" : "up");

  /** One frame: letters going down fall and bounce, letters going back are pulled up by a spring. */
  const step = (dt: number) => {
    let busyNow = false;
    bodies.current.forEach((b, i) => {
      if (b.still) return;
      const lie = lies.current[i] ?? { dx: 0, dy: 0, turn: 0 };
      if (b.wait > 0) {
        b.wait -= dt;
        busyNow = true;
        return;
      }
      if (b.state === "up") {
        const x = stepSpring({ x: b.x, v: b.vx }, 0, dt * 1000, HOME);
        const y = stepSpring({ x: b.y, v: b.vy }, 0, dt * 1000, HOME);
        const r = stepSpring({ x: b.r, v: b.vr }, 0, dt * 1000, HOME);
        Object.assign(b, { x: x.x, vx: x.v, y: y.x, vy: y.v, r: r.x, vr: r.v });
        if (Math.abs(b.x) + Math.abs(b.y) + Math.abs(b.r) < 0.3 && Math.abs(b.vy) + Math.abs(b.vx) + Math.abs(b.vr) < 6) Object.assign(b, body());
      } else {
        const floor = b.state === "gone" ? lie.dy + 120 : lie.dy;
        b.vy += GRAVITY * dt;
        b.y += b.vy * dt;
        // Sideways and turning keep pace with the fall, so it lands lying the way it stays.
        const pull = 1 - Math.exp(-dt * 11);
        b.x += (lie.dx - b.x) * pull;
        b.r += ((b.state === "gone" ? lie.turn * 1.3 : lie.turn) - b.r) * pull;
        if (b.y >= floor) {
          b.y = floor;
          b.vy = b.state === "gone" || b.vy < 260 ? 0 : -b.vy * 0.24;
          if (b.vy === 0 && Math.abs(lie.dx - b.x) < 0.3 && Math.abs(lie.turn - b.r) < 0.6) Object.assign(b, { x: lie.dx, r: lie.turn, still: true });
          if (b.state === "gone") b.still = true;
        }
      }
      if (!b.still) busyNow = true;
      paint(i);
    });
    return busyNow;
  };

  const run = () => {
    if (raf.current) return;
    let last = performance.now();
    const frame = (at: number) => {
      let left = Math.min(0.05, Math.max(0, (at - last) / 1000));
      last = at;
      let more = true;
      // Small steps, so a slow frame does not push a letter through the floor.
      while (left > 0 && more) {
        const dt = Math.min(left, 1 / 120);
        more = step(dt);
        left -= dt;
      }
      raf.current = more ? requestAnimationFrame(frame) : 0;
    };
    raf.current = requestAnimationFrame(frame);
  };

  /** Put every letter where it belongs at once: first paint, a new size, reduced motion. */
  const place = () => {
    bodies.current.forEach((b, i) => {
      const state = wanted(i);
      const lie = lies.current[i] ?? { dx: 0, dy: 0, turn: 0 };
      Object.assign(b, body(), { state }, state === "up" ? {} : { x: lie.dx, y: lie.dy + (state === "gone" ? 120 : 0), r: lie.turn });
      paint(i);
    });
  };

  const measure = () => {
    const root = stage.current;
    if (!root) return;
    const pen = document.createElement("canvas").getContext("2d");
    const first = marks.current.find(Boolean);
    if (pen && first) {
      const s = getComputedStyle(first);
      pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    }
    const box = root.getBoundingClientRect();
    const scale = layoutScale(root);
    // The place each letter holds in the name does not move; the letter inside it does.
    const boxes = all.map((p, i) => {
      const el = marks.current[i];
      const slot = el?.parentElement;
      if (p.space || !el || !slot) return null;
      const ink = inkOf(slot, pen, box, scale);
      el.style.transformOrigin = `${ink.ox.toFixed(2)}px ${ink.oy.toFixed(2)}px`;
      return ink;
    });
    lies.current = heap(boxes, root.offsetHeight - 1, root.offsetWidth);
  };

  // A new name, a new width or a late font: measure again and put everything in its place.
  useLayoutEffect(() => {
    const root = stage.current;
    if (!root) return;
    marks.current.length = all.length;
    bodies.current = all.map(body);
    const redo = () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      measure();
      place();
    };
    redo();
    let width = root.offsetWidth;
    let live = true;
    void document.fonts?.ready.then(() => live && redo());
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => root.offsetWidth !== width && ((width = root.offsetWidth), redo()));
    ro?.observe(root);
    return () => {
      live = false;
      ro?.disconnect();
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [all]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    latest.current = { count: typed.count, gone };
    if (prefersReducedMotion()) return place();
    let falling = 0;
    let rising = 0;
    bodies.current.forEach((b, i) => {
      const state = wanted(i);
      if (b.state === state) return;
      const from = b.state;
      Object.assign(b, { state, still: false });
      // A pasted name comes down as a quick run from the left; the way back goes from the right.
      if (state === "down") Object.assign(b, { wait: Math.min(falling++ * 0.028, 0.5), vy: from === "up" ? -60 : 0, vx: 0, vr: 0 });
      else if (state === "gone") Object.assign(b, { wait: chance(i, 4) * 0.12, vy: -120 });
      else {
        // From under the floor it comes up from just below.
        if (from === "gone") b.y = Math.min(b.y, (lies.current[i]?.dy ?? 0) + 60);
        b.wait = 0;
        rising++;
      }
    });
    if (rising > 1) {
      let k = 0;
      for (let i = bodies.current.length - 1; i >= 0; i--) if (bodies.current[i]!.state === "up" && !bodies.current[i]!.still) bodies.current[i]!.wait = Math.min(k++ * 0.016, 0.3);
    }
    run();
  }, [typed.count, gone, all]); // eslint-disable-line react-hooks/exhaustive-deps

  /** The heap jumps a little: it was meant to go, and did not. */
  const hop = () => {
    if (prefersReducedMotion()) return;
    bodies.current.forEach((b, i) => {
      if (b.state !== "down") return;
      Object.assign(b, { still: false, wait: chance(i, 5) * 0.04, vy: -230 - chance(i, 6) * 140 });
    });
    run();
  };

  // The control that had the focus is gone after a deletion and after an undo: hand it on.
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    if (status === "deleted") (undo.current ?? doneLine.current)?.focus({ preventScroll: true });
    if (status === "idle") input.current?.focus({ preventScroll: true });
    if (status === "deleted" || status === "idle") moved.current = false;
  }, [status]);

  const act = async (fn: (() => void | Promise<unknown>) | undefined, during: "deleting" | "undoing", then: "deleted" | "idle", back: "deleted" | "idle") => {
    setError(null);
    const asked = name;
    try {
      const out = fn?.();
      if (out && typeof out.then === "function") {
        setStatus(during);
        await out;
      }
      if (asked !== nameNow.current) return;
      // Only if it is still here: someone may have gone on with something else.
      const here = document.activeElement;
      moved.current = !here || here === document.body || !!stage.current?.closest("form")?.contains(here);
      setStatus(then);
      if (then === "idle") setText("");
    } catch (e) {
      if (asked !== nameNow.current) return;
      setStatus(back);
      setError(messageOf(e) ?? t.failed);
      if (during === "undoing") return;
      hop();
      // Safari gives a pressed button no focus, so trying again would start from the top of the page.
      if (document.activeElement === document.body) press.current?.focus({ preventScroll: true });
    }
  };
  const nameNow = useRef(name);
  useEffect(() => {
    nameNow.current = name;
  }, [name]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (busy || gone || composing) return;
    if (!ready) {
      setSlips((n) => n + 1);
      return;
    }
    void act(onDelete, "deleting", "deleted", "idle");
  };

  const change = (value: string, building: boolean) => {
    setText(value);
    setError(null);
    if (building) return;
    const now = readTyped(name, value, matchCase);
    const before = readTyped(name, text, matchCase);
    // Only when the last thing typed was the slip, not while letters after it are taken away.
    if (now.slip === "wrong" && (before.slip !== "wrong" || value.length > text.length)) setSlips((n) => n + 1);
  };

  const size = total.length <= 12 ? "text-[40px] leading-[48px]" : total.length <= 22 ? "text-[30px] leading-[38px]" : total.length <= 48 ? "text-[22px] leading-[30px]" : "text-[16px] leading-[24px]";
  const hint = error ? null : slip === "wrong" ? (over ? t.extra : t.wrong(next)) : slip === "accent" ? t.accent(next) : null;

  return (
    <form
      data-slot="type-to-delete"
      aria-labelledby={`${id}-title`}
      onSubmit={submit}
      className={cn("w-full max-w-md rounded-2xl border bg-card p-4 text-card-foreground shadow-xs sm:p-5", className)}
    >
      {/* Once it is deleted, the question and the name have nothing more to say: when the letters are through the floor, the card closes up. */}
      <div style={{ transitionDelay: gone ? `${CLOSE_AFTER}ms` : "0ms" }} className={cn("grid transition-[grid-template-rows] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", gone ? "grid-rows-[0fr]" : "grid-rows-[1fr]")}>
        <div inert={gone} className="min-h-0 min-w-0 overflow-hidden">
          <Heading id={`${id}-title`} className="text-[16px] leading-snug font-semibold tracking-[-0.01em] text-balance">
            {title}
          </Heading>
          {description && <div className="mt-1 text-[13px] leading-relaxed text-pretty text-muted-foreground">{description}</div>}

          {/* The name, and the air under it. The bottom edge is the top of the field: that is what the letters land on. */}
          <div ref={stage} aria-hidden="true" className="relative mt-5 overflow-hidden select-none" style={{ paddingBottom: DROP }}>
            <p dir="auto" className={cn("text-center font-semibold tracking-[-0.02em]", size)} onPointerDown={(e) => (e.preventDefault(), !gone && input.current?.focus())}>
              {words(all).map((word, w) => (
                <span key={w} className="inline-block max-w-full">
                  {word.map(({ piece, index }) => {
                    const at = !gone && typed.count < piece.end && (index === 0 || typed.count >= all[index - 1]!.end);
                    const down = piece.end <= typed.count;
                    return (
                      <span key={index} className="relative inline-block whitespace-pre">
                        {/* Holds the place, so the name keeps its shape while letters are away. */}
                        <span className="invisible">{piece.text}</span>
                        <span ref={(el) => void (marks.current[index] = el)} className={cn("absolute inset-0 transition-colors duration-(--su-dur-slow) will-change-transform motion-reduce:transition-none", (down || gone) && "text-destructive")}>
                          <span key={at ? slips : 0} className={cn("block", at && slips > 0 && slip === "wrong" && "animate-[su-type-to-delete-shake_340ms_var(--su-ease-out)] motion-reduce:animate-none")}>
                            {piece.text}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "absolute inset-x-[1.5px] bottom-0 h-[2.5px] rounded-full transition-[background-color,opacity] duration-(--su-dur) motion-reduce:transition-none",
                            at ? (slip === "wrong" ? "bg-destructive forced-colors:bg-[Highlight]" : "bg-foreground forced-colors:bg-[CanvasText]") : "bg-foreground/12 forced-colors:bg-[GrayText]",
                            (gone || (!at && !down)) && "opacity-0",
                          )}
                        />
                      </span>
                    );
                  })}
                </span>
              ))}
            </p>
          </div>
        </div>
      </div>

      {gone ? (
        // It starts as tall as the field and buttons it takes the place of.
        <div key="done" style={{ transitionDelay: `${CLOSE_AFTER}ms` }} className="flex min-h-9 flex-wrap items-center justify-between gap-3 transition-[min-height] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none starting:min-h-[84px]">
          <p id={`${id}-done`} ref={doneLine} tabIndex={-1} className="min-w-0 flex-1 basis-40 text-[13.5px] leading-snug text-pretty break-words outline-none">
            {t.done(name)}
            {error && (
              <span role="alert" className={cn("mt-0.5 block text-[13px]", STATE_TEXT.failed)}>
                {error}
              </span>
            )}
          </p>
          {onUndo && (
            <Button ref={undo} size="lg" variant="secondary" aria-describedby={`${id}-done`} loading={status === "undoing"} onClick={() => void act(onUndo, "undoing", "idle", "deleted")}>
              {t.undo}
            </Button>
          )}
        </div>
      ) : (
        <div key="ask">
          <Input
            ref={input}
            size="lg"
            value={text}
            readOnly={busy}
            aria-label={`${t.field}: ${name}`}
            aria-describedby={`${id}-hint`}
            invalid={slip === "wrong"}
            placeholder={t.field}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            dir="auto"
            onChange={(e) => change(e.target.value, composing || (e.nativeEvent as InputEvent).isComposing === true)}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={(e) => {
              setComposing(false);
              change(e.currentTarget.value, false);
            }}
            onKeyDown={(e) => {
              // The button is off until the name matches, and an off button also stops Enter.
              if (e.key !== "Enter" || e.nativeEvent.isComposing || e.keyCode === 229) return;
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }}
          />
          <div className="mt-3 flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
            <p id={`${id}-hint`} role={error ? "alert" : "status"} className={cn("min-h-5 min-w-0 flex-1 basis-40 text-[13px] leading-snug text-pretty", error || slip === "wrong" ? STATE_TEXT.failed : "text-muted-foreground")}>
              {error ?? hint ?? (ready && status === "idle" ? t.ready : null)}
            </p>
            <div className="flex gap-2">
              {onCancel && (
                <Button size="lg" variant="ghost" disabled={busy} onClick={onCancel}>
                  {t.cancel}
                </Button>
              )}
              <Button ref={press} type="submit" size="lg" variant="destructive" disabled={!ready} loading={status === "deleting"}>
                {t.submit}
              </Button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

export default TypeToDelete;
