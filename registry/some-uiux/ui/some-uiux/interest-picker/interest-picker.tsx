"use client";
/* Adapted from Malay146/uibrik (MIT, Copyright (c) 2026 uibrik) components/interest-picker/interest-picker.tsx at 5752467.
   Rewritten for some-uiux: empty places that show how many are needed, groups, a full tray that explains itself, saving and
   failure, form fields, and focus that never gets lost when a chip changes sides. */

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { TickNumber, useFlip } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";

export interface InterestOption {
  value: string;
  label: string;
  /** 16px glyph before the label. */
  icon?: ReactNode;
  /** Options with the same group stand together under its name. */
  group?: string;
}

export interface InterestPickerProps {
  options: readonly InterestOption[];
  /** The question. */
  title: ReactNode;
  description?: ReactNode;
  /** Picked values in the order they were picked. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (picked: string[]) => void;
  /** Picks needed to go on. Default 3; 0 makes it optional. */
  min?: number;
  /** Most picks there is room for. */
  max?: number;
  /** Return a promise while you save: the button waits for it, and a rejection keeps the picks and offers another try. */
  onContinue?: (picked: string[]) => void | Promise<unknown>;
  /** The button once there are enough picks. A function gets the count, so 0 can read "Skip". Default "Continue". */
  continueLabel?: string | ((count: number) => string);
  /** What to say when saving failed. */
  errorText?: string;
  /** Submit the picks with a form: one hidden input each. */
  name?: string;
  /** Heading level of the title. Default 3. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

/** The plus that turns into a cross as its chip changes sides. */
const Sign = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className={cn("size-3.5 shrink-0 opacity-60", on && "rotate-45")}>
    <path d="M7 2.75v8.5M2.75 7h8.5" />
  </svg>
);

export function InterestPicker({ options, title, description, value, defaultValue = [], onValueChange, min = 3, max, onContinue, continueLabel = "Continue", errorText = "That didn’t save. Your picks are still here.", name, headingLevel = 3, className }: InterestPickerProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
  const [own, setOwn] = useState<readonly string[]>(defaultValue);
  const byValue = new Map(options.map((o) => [o.value, o]));
  const picked = (value ?? own).filter((v) => byValue.has(v));
  const pool = options.filter((o) => !picked.includes(o.value));
  const full = max !== undefined && picked.length >= max;
  const missing = Math.max(0, min - picked.length);
  const [status, setStatus] = useState<"idle" | "saving" | "failed">("idle");
  const [say, setSay] = useState("");
  // Chips and the footer glide to where they belong, from the tray to the list and back.
  useFlip(root, { selector: "[data-su-flip]" });

  // A chip that changes sides is a new button, so focus is handed on: to the one that took its place, or the nearest left.
  const next = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (!next.current) return;
    root.current?.querySelector<HTMLElement>(next.current)?.focus({ preventScroll: true });
    next.current = null;
  });
  const chipAt = (v: string | undefined) => (v ? `[data-su-flip="${CSS.escape(v)}"]` : null);

  const count = (n: number) => (max !== undefined ? `${n} of ${max} picked` : `${n} picked`);
  const toggle = (o: InterestOption) => {
    if (status === "saving") return;
    const on = picked.includes(o.value);
    if (!on && full) {
      setSay(`You have ${max}, which is all there is room for. Take one out first.`);
      return;
    }
    const after = on ? picked.filter((v) => v !== o.value) : [...picked, o.value];
    const side = on ? picked : shown.map((p) => p.value);
    const at = side.indexOf(o.value);
    next.current = chipAt(side[at + 1] ?? side[at - 1]) ?? (on ? chipAt(o.value) : "[data-continue]");
    if (value === undefined) setOwn(after);
    onValueChange?.(after);
    setStatus("idle");
    const need = min - after.length;
    setSay(`${o.label} ${on ? "taken out" : "added"}. ${count(after.length)}${need > 0 ? `, ${need} more to go` : max !== undefined && after.length >= max ? ", that is all of them" : ""}.`);
  };

  const go = async () => {
    if (status === "saving") return;
    if (missing) {
      setSay(`Pick ${missing} more to go on.`);
      root.current?.querySelector<HTMLElement>("[data-pool] button")?.focus();
      return;
    }
    const result = onContinue?.(picked);
    if (!result || typeof result.then !== "function") return;
    setStatus("saving");
    try {
      await result;
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  };

  const chip = (o: InterestOption, on: boolean) => {
    const off = !on && full;
    return (
      <li key={o.value} className="max-w-full">
        <button
          type="button"
          data-su-flip={o.value}
          aria-pressed={on}
          aria-disabled={off || status === "saving" || undefined}
          onClick={() => toggle(o)}
          className={cn(
            "inline-flex min-h-9 max-w-full cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-left text-[13.5px] font-medium transition-[background-color,color,border-color,opacity] duration-(--su-dur-slow) motion-reduce:transition-none pointer-coarse:min-h-11 [&>svg]:size-4",
            on
              ? "border-transparent bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))]"
              : "bg-card hover:border-foreground/25 hover:bg-muted/60",
            off && "cursor-not-allowed border-dashed text-muted-foreground hover:border-border hover:bg-card",
            status === "saving" && "cursor-progress",
            focusRing,
          )}
        >
          {o.icon}
          <span className="min-w-0 [overflow-wrap:anywhere]">{o.label}</span>
          <span className="contents [&>svg]:size-3.5">
            <Sign on={on} />
          </span>
        </button>
      </li>
    );
  };

  const groups = [...new Set(options.map((o) => o.group))].map((group) => ({ group, options: pool.filter((o) => o.group === group) })).filter((g) => g.options.length);
  /** The pool in the order it is drawn, which is what "the next one" means. */
  const shown = groups.flatMap((g) => g.options);
  const label = missing ? (picked.length ? `Pick ${missing} more` : `Pick ${missing} to go on`) : typeof continueLabel === "function" ? continueLabel(picked.length) : continueLabel;

  return (
    <div ref={root} data-slot="interest-picker" role="group" aria-labelledby={`${id}-t`} className={cn("relative w-full max-w-lg rounded-2xl border bg-card p-4 text-card-foreground shadow-xs sm:p-5", className)}>
      <Heading id={`${id}-t`} className="text-[17px] leading-snug font-semibold tracking-[-0.01em] text-balance">
        {title}
      </Heading>
      {description && <p className="mt-1 text-[13.5px] leading-relaxed text-pretty text-muted-foreground">{description}</p>}

      <ul aria-label="Your picks" className="mt-4 flex min-h-[54px] flex-wrap content-start gap-2 rounded-2xl bg-muted/60 p-2 pointer-coarse:min-h-[62px]">
        {picked.map((v) => chip(byValue.get(v)!, true))}
        {/* The places still to fill. */}
        {Array.from({ length: missing }, (_, i) => (
          <li key={`empty-${i}`} aria-hidden="true" className="h-9 w-20 rounded-full border border-dashed border-foreground/20 pointer-coarse:h-11" />
        ))}
        {!picked.length && !missing && (
          <li aria-hidden="true" className="px-2 py-2 text-[13px] text-muted-foreground">
            Nothing picked
          </li>
        )}
      </ul>

      <div data-pool="" className="mt-4 grid gap-3.5">
        {groups.map((g, i) => (
          <div key={g.group ?? ""}>
            {g.group && (
              <p id={`${id}-g${i}`} className="mb-2 text-[12.5px] font-medium text-muted-foreground">
                {g.group}
              </p>
            )}
            <ul aria-labelledby={g.group ? `${id}-g${i}` : undefined} aria-label={g.group ? undefined : "Choose from"} className="flex flex-wrap gap-2">
              {g.options.map((o) => chip(o, false))}
            </ul>
          </div>
        ))}
        {!groups.length && <p className="text-[13px] text-muted-foreground">That is all of them.</p>}
      </div>

      <div data-su-flip="su-interest-footer" className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t pt-4">
        <p className="min-w-0 flex-1 text-[13px] text-muted-foreground tabular-nums">
          <TickNumber value={picked.length} />
          {max !== undefined ? ` of ${max} picked` : " picked"}
          {full && ". Take one out to swap it."}
        </p>
        <Button data-continue="" size="lg" variant={missing ? "secondary" : "primary"} aria-disabled={missing > 0 || undefined} loading={status === "saving"} onClick={go} className={cn(missing > 0 && "text-muted-foreground")}>
          {label}
        </Button>
        {status === "failed" && (
          <p role="alert" className={cn("basis-full text-[13px]", STATE_TEXT.failed)}>
            {errorText}
          </p>
        )}
      </div>
      {name && picked.map((v) => <input key={v} type="hidden" name={name} value={v} />)}
      <p role="status" className="sr-only">
        {say}
      </p>
    </div>
  );
}

export default InterestPicker;
