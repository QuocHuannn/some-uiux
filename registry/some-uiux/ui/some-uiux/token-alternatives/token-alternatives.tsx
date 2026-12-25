"use client";
/** @registry name="token-alternatives" type="ui" title="Token Alternatives" description="An answer with the words the model nearly wrote differently underlined: open one for the alternatives and their odds, pick one to rewrite the rest, and a confidence view." */
/* Adapted from kokonut-labs/kokonutui (MIT, © 2025 kokonutUI) components/kokonutui/ai-token-alternatives.tsx @e143ddf. */

import { Fragment, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { Switch } from "@/components/ui/some-uiux/switch";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { defaultChoice, normalizeAnswer, tokenizeAnswer, type AnswerPiece, type AnswerToken, type ComposedAnswer, type TokenSlot } from "./token-alternatives-utils";

export * from "./token-alternatives-utils";

export interface TokenAlternativesProps {
  /** The words the model nearly wrote differently, each with its options. */
  slots: TokenSlot[];
  /**
   * Builds the answer from the word picked in each slot. Return it, or a Promise of it: after a pick the words up to
   * that one stay and the rest is written again once it arrives. `signal` aborts when another pick replaces this one.
   * Throw and the answer shows the error's message.
   */
  compose: (choice: Record<string, string>, signal: AbortSignal) => ComposedAnswer | Promise<ComposedAnswer>;
  /** The question, drawn as the user's bubble above the answer. */
  prompt?: ReactNode;
  /** Start with the confidence view on. */
  defaultHeat?: boolean;
  /** Every pick, with the whole choice. */
  onChoiceChange?: (choice: Record<string, string>) => void;
  className?: string;
}

const MENU_WIDTH = 240;

const REDUCED = "(prefers-reduced-motion: reduce)";
const onReducedChange = (notify: () => void) => {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", notify);
  return () => mq.removeEventListener("change", notify);
};

/** The answer for the current choice. A Promise keeps the old answer (cut by the caller) until the new one lands. */
function useAnswer(compose: TokenAlternativesProps["compose"], choice: Record<string, string>, fallback: TokenSlot[]) {
  const [answer, setAnswer] = useState<{ pieces: AnswerPiece[]; slots: TokenSlot[]; loading: boolean; error?: string; choice?: Record<string, string> }>({ pieces: [], slots: fallback, loading: false });
  const composeRef = useRef(compose);
  useEffect(() => {
    composeRef.current = compose;
  });
  useEffect(() => {
    const controller = new AbortController();
    let result: ComposedAnswer | Promise<ComposedAnswer>;
    try {
      result = composeRef.current(choice, controller.signal);
    } catch (e) {
      result = Promise.reject(e);
    }
    const ready = result instanceof Promise ? null : normalizeAnswer(result, fallback);
    setAnswer((a) => (ready ? { ...ready, choice, loading: false } : { ...a, loading: true, error: undefined }));
    if (result instanceof Promise)
      result.then(
        (next) => {
          if (!controller.signal.aborted) setAnswer({ ...normalizeAnswer(next, fallback), choice, loading: false });
        },
        (e: unknown) => {
          if (!controller.signal.aborted) setAnswer((a) => ({ ...a, choice, loading: false, error: e instanceof Error && e.message ? e.message : "Could not write the rest. Try another word." }));
        },
      );
    return () => controller.abort();
  }, [choice, fallback]);
  // An error is about the pick it came from, not the next one.
  const current = answer.choice === choice;
  return { ...answer, current, error: current ? answer.error : undefined };
}

function Word({ token, heat, active, edited, onToggle, buttonRef }: { token: AnswerToken; heat: boolean; active: boolean; edited: boolean; onToggle: () => void; buttonRef: (el: HTMLButtonElement | null) => void }) {
  // The less sure the model was, the warmer the word in the confidence view.
  const warmth = heat ? Math.max(0, Math.min(1, (0.95 - token.p) / 0.75)) : 0;
  const style = heat ? { backgroundColor: `color-mix(in srgb, var(--color-amber-500) ${Math.round(warmth * 38)}%, transparent)` } : undefined;
  const enter = "motion-safe:animate-[su-word_var(--su-dur-slow)_var(--su-ease-out)_both]";
  if (!token.slot)
    return (
      <>
        <span style={style} className={cn("rounded-[3px] transition-[background-color] duration-(--su-dur-slow) [box-decoration-break:clone]", enter)}>
          {token.word}
        </span>
      </>
    );
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={active}
        aria-label={`${token.word}, ${Math.round(token.p * 100)}% likely${edited ? ", changed" : ""}. Show other words`}
        onClick={onToggle}
        style={style}
        className={cn(
          "-mx-0.5 cursor-pointer rounded-[4px] px-0.5 underline decoration-[1.5px] underline-offset-[5px] transition-[background-color,text-decoration-color] duration-(--su-dur-fast) [box-decoration-break:clone] pointer-coarse:py-1",
          edited ? "decoration-[color:var(--su-accent,var(--color-indigo-500))] decoration-solid" : "decoration-muted-foreground/70 decoration-dotted",
          !heat && (active ? "bg-[color-mix(in_srgb,var(--su-accent,var(--color-indigo-500))_12%,transparent)]" : "hover:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)]"),
          focusRing,
          "focus-visible:outline-offset-1",
          enter,
        )}
      >
        {token.word}
      </button>
    </>
  );
}

function Alternatives({ slot, current, x, y, labelledBy, onPick, onClose }: { slot: TokenSlot; current: string; x: number; y: number; labelledBy: string; onPick: (text: string) => void; onClose: (refocus: boolean) => void }) {
  const listRef = useRef<HTMLDivElement>(null);
  const options = [...slot.options].sort((a, b) => b.p - a.p);
  useEffect(() => {
    listRef.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
  }, []);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = [...(listRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])];
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      items.at((at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length)?.focus();
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      items[e.key === "Home" ? 0 : items.length - 1]?.focus();
    } else if (e.key === "Escape" || e.key === "Tab") {
      e.preventDefault();
      onClose(true);
    }
  };
  return (
    <div
      ref={listRef}
      role="listbox"
      aria-labelledby={labelledBy}
      onKeyDown={onKeyDown}
      style={{ left: x, top: y, width: MENU_WIDTH }}
      className={cn(
        "absolute z-20 origin-top-left rounded-xl bg-popover p-1 text-popover-foreground",
        "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_12px_32px_-12px_rgb(0_0_0/0.3),0_2px_6px_rgb(0_0_0/0.06)]",
        "motion-safe:animate-[su-pop_var(--su-dur-fast)_var(--su-ease-out)_both]",
      )}
    >
      <p id={labelledBy} className="px-2 pt-1 pb-1.5 text-[11.5px] text-muted-foreground">
        Words it weighed here
      </p>
      {options.map((o) => {
        const selected = o.text === current;
        return (
          <button
            key={o.text}
            type="button"
            role="option"
            aria-selected={selected}
            onClick={() => onPick(o.text)}
            className="flex h-8 w-full items-center gap-2.5 rounded-lg px-2 text-left outline-none transition-colors duration-(--su-dur-fast) hover:bg-muted focus-visible:bg-muted focus-visible:shadow-[inset_0_0_0_2px_var(--ring)] pointer-coarse:h-10"
          >
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{o.text}</span>
            <span aria-hidden="true" className="h-1 w-12 flex-none overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_9%,transparent)]">
              <span className={cn("block h-full origin-left rounded-full", selected ? "bg-[color:var(--su-accent,var(--color-indigo-500))]" : "bg-muted-foreground/60")} style={{ transform: `scaleX(${Math.min(1, Math.max(0, o.p))})` }} />
            </span>
            <span className="w-8 flex-none text-right font-mono text-[11px] tabular-nums text-muted-foreground">{Math.round(o.p * 100)}%</span>
            <svg aria-hidden="true" viewBox="0 0 12 12" className={cn("size-3 flex-none", !selected && "invisible")}>
              <path d="M2.5 6.5l2.5 2.5 4.5-5.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        );
      })}
    </div>
  );
}

/**
 * An answer with the words the model nearly wrote differently underlined. Open one to see what else it weighed
 * and how likely each was; pick another and the rest of the answer is written again from there. A confidence
 * view warms the words it was least sure of.
 */
export function TokenAlternatives({ slots: startSlots, compose, prompt, defaultHeat = false, onChoiceChange, className }: TokenAlternativesProps) {
  const [fallback, setFallback] = useState(startSlots);
  const [choice, setChoice] = useState(() => defaultChoice(fallback));
  // Other slots, or slots that come after mount: compared by content, and a pick that is still on offer stays.
  if (fallback !== startSlots && JSON.stringify(fallback) !== JSON.stringify(startSlots)) {
    const before = defaultChoice(fallback);
    setFallback(startSlots);
    setChoice({ ...defaultChoice(startSlots), ...Object.fromEntries(startSlots.flatMap((s) => (choice[s.id] !== before[s.id] && s.options.some((o) => o.text === choice[s.id]) ? [[s.id, choice[s.id]!]] : []))) });
  }
  const answer = useAnswer(compose, choice, fallback);
  const { slots } = answer;
  // Words up to the last pick stay while the rest is written again.
  const [keep, setKeep] = useState(0);
  const [shown, setShown] = useState(0);
  const [open, setOpen] = useState<{ slot: string; x: number; y: number } | null>(null);
  const [heat, setHeat] = useState(defaultHeat);
  const [edited, setEdited] = useState(false);
  const reduced = useSyncExternalStore(onReducedChange, () => window.matchMedia(REDUCED).matches, () => false);
  const [minHeight, setMinHeight] = useState<number>();
  const boxRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const wordRefs = useRef(new Map<string, HTMLButtonElement>());
  const id = useId();

  const tokens = useMemo(() => tokenizeAnswer(answer.pieces, choice, slots), [answer.pieces, choice, slots]);
  const waiting = answer.loading;
  const cut = waiting || Boolean(answer.error);
  // Reduced motion: the whole answer at once.
  if (reduced && !cut && answer.current && shown < tokens.length) setShown(tokens.length);
  const visible = cut ? Math.min(shown, keep) : shown;
  const streaming = waiting || (!cut && shown < tokens.length);

  // Write the answer out a word at a time.
  useEffect(() => {
    if (!streaming || waiting) return;
    const word = tokens[shown]?.word ?? "";
    const t = setTimeout(() => setShown((n) => n + 1), 26 + Math.min(40, word.length * 6));
    return () => clearTimeout(t);
  }, [shown, streaming, waiting, tokens]);

  const focusWord = (slotId: string) => requestAnimationFrame(() => wordRefs.current.get(slotId)?.focus({ preventScroll: true }));

  const rewrite = (next: Record<string, string>, fromIndex: number) => {
    setMinHeight(textRef.current?.offsetHeight);
    setEdited(true);
    setChoice(next);
    onChoiceChange?.(next);
    // Keep everything up to the changed word, then write the rest again.
    setShown(fromIndex + 1);
    setKeep(fromIndex + 1);
  };

  const pick = useCallback(
    (slotId: string, text: string) => {
      setOpen(null);
      focusWord(slotId);
      if (choice[slotId] === text) return;
      rewrite({ ...choice, [slotId]: text }, tokens.findIndex((t) => t.slot === slotId));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [choice, tokens],
  );

  const toggle = (token: AnswerToken) => {
    const slotId = token.slot;
    const button = slotId ? wordRefs.current.get(slotId) : undefined;
    const box = boxRef.current;
    if (!slotId || !button || !box) return;
    if (open?.slot === slotId) return setOpen(null);
    const b = button.getBoundingClientRect();
    const r = box.getBoundingClientRect();
    setOpen({ slot: slotId, x: Math.max(8, Math.min(b.left - r.left - 8, r.width - MENU_WIDTH - 8)), y: b.bottom - r.top + 6 });
  };

  const close = useCallback(
    (refocus: boolean) => {
      const slotId = open?.slot;
      setOpen(null);
      if (refocus && slotId) wordRefs.current.get(slotId)?.focus({ preventScroll: true });
    },
    [open],
  );

  // A press outside closes the list.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const groups: AnswerToken[][] = [];
  for (const t of tokens.slice(0, visible)) {
    if (t.lead || groups.length === 0) groups.push([t]);
    else groups[groups.length - 1]!.push(t);
  }
  const edits = slots.filter((s) => s.id in choice && choice[s.id] !== s.options[0]?.text);
  const openSlot = slots.find((s) => s.id === open?.slot);

  return (
    <section aria-label="Answer with alternative words" data-slot="token-alternatives" data-state={streaming ? "streaming" : "idle"} className={cn("w-full max-w-lg rounded-2xl border bg-card text-card-foreground shadow-xs", className)}>
      {prompt && (
        <div className="flex justify-end px-4 pt-4">
          <p className="max-w-[85%] rounded-2xl rounded-br-md bg-muted px-3.5 py-2 text-[13.5px] leading-snug">{prompt}</p>
        </div>
      )}

      <div ref={boxRef} className="relative px-4 pt-4 pb-5">
        <p ref={textRef} aria-busy={streaming} className="text-[15px] leading-7 text-pretty text-foreground/90" style={{ minHeight: streaming ? minHeight : undefined }}>
          {groups.map((group) => (
            <Fragment key={group[0]!.key}>
              {group[0]!.lead}
              {/* A word and the punctuation stuck to it never wrap apart. */}
              <span className="whitespace-nowrap">
                {group.map((t) => (
                  <Word
                    key={t.key}
                    token={t}
                    heat={heat}
                    active={open?.slot === t.slot && Boolean(t.slot)}
                    edited={Boolean(t.slot) && edits.some((s) => s.id === t.slot)}
                    onToggle={() => toggle(t)}
                    buttonRef={(el) => {
                      if (t.slot && el) wordRefs.current.set(t.slot, el);
                    }}
                  />
                ))}
              </span>
            </Fragment>
          ))}
          {streaming && <span aria-hidden="true" className="ml-0.5 inline-block h-4 w-[7px] translate-y-[3px] rounded-[2px] bg-foreground/80 motion-safe:animate-pulse" />}
        </p>
        {answer.error && (
          <p role="alert" className="mt-2 text-[12.5px] text-red-700 dark:text-red-300">
            {answer.error}
          </p>
        )}
        {open && openSlot && <Alternatives key={openSlot.id} slot={openSlot} current={choice[openSlot.id] ?? ""} x={open.x} y={open.y} labelledBy={`${id}-alt`} onPick={(text) => pick(openSlot.id, text)} onClose={close} />}
      </div>

      <footer className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 border-t px-4 py-2.5">
        <Switch checked={heat} onCheckedChange={setHeat} label={<span className="text-[12.5px] text-muted-foreground">Confidence</span>} />
        <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1.5">
          {edits.length === 0 ? (
            <p className="text-[12.5px] text-muted-foreground">Press a dotted word to swap it</p>
          ) : (
            <>
              {edits.map((slot) => (
                <span key={slot.id} className="inline-flex h-6 max-w-full items-center gap-1 rounded-full bg-muted pr-0.5 pl-2 text-[12px] motion-safe:animate-[su-pop_var(--su-dur-fast)_var(--su-ease-out)_both]">
                  <del className="truncate text-muted-foreground decoration-muted-foreground/70">{slot.options[0]?.text}</del>
                  <span aria-hidden="true" className="text-muted-foreground">→</span>
                  <ins className="truncate font-medium no-underline">{choice[slot.id]}</ins>
                  <button
                    type="button"
                    aria-label={`Back to ${slot.options[0]?.text}`}
                    onClick={() => pick(slot.id, slot.options[0]?.text ?? "")}
                    className={cn("relative grid size-5 flex-none place-items-center rounded-full text-muted-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_9%,transparent)] hover:text-foreground pointer-coarse:after:absolute pointer-coarse:after:-inset-2", focusRing)}
                  >
                    <svg aria-hidden="true" viewBox="0 0 12 12" className="size-2.5">
                      <path d="m3 3 6 6M9 3 3 9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </button>
                </span>
              ))}
              {edits.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const first = tokens.findIndex((t) => t.slot && edits.some((s) => s.id === t.slot));
                    const slotId = tokens[first]?.slot;
                    rewrite(defaultChoice(slots), first);
                    if (slotId) focusWord(slotId);
                  }}
                  className={cn("inline-flex h-6 items-center gap-1 rounded-full px-2 text-[12px] text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}
                >
                  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-3">
                    <path d="M3.25 8a4.75 4.75 0 1 0 1.4-3.36M3.25 3v2.25H5.5" />
                  </svg>
                  Reset
                </button>
              )}
            </>
          )}
        </div>
      </footer>
      <p aria-live="polite" className="sr-only">
        {edited && !streaming ? "Answer updated" : ""}
      </p>
    </section>
  );
}

export default TokenAlternatives;
