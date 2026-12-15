"use client";
/** @registry name="copy-button" type="ui" title="Copy Button" description="Copy a value with confirmation in place: the copy glyph gives way to a drawn check and the label to Copied, without the button changing width. A blocked clipboard or a value that fails to load shakes an alert and reads Failed; it is announced either way, and pressing again retries." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/copy-button/copy-button.tsx and lib/use-copy-feedback.ts via https://uiarc.dev/r/copy-button.json (fetched 2026-12-15).

/**
 * CopyButton: copies `value` (a string, or a function that returns one, sync or async: a token fetched on demand).
 * The label cell holds the widest of its three words invisibly, so the button never resizes and nothing around it
 * moves. Copied: the glyph becomes a check that draws itself in the success colour and the word settles in; copying
 * again redraws it and restarts the timer. Failed (the clipboard refused and the textarea fallback too, or the value
 * function threw): an alert shakes in the danger colour. Both are announced in a polite live region and fall back to
 * the idle look after `resetAfter`. Icon-only buttons are named by `label` and show it in a tooltip that follows the
 * state. Reduced motion: no draw, no shake, no rise.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn, writeClipboard } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { buttonClass, type ButtonSize } from "../button";
import { Spinner } from "../spinner";
import { Tooltip } from "../tooltip";

export type CopyState = "idle" | "loading" | "copied" | "failed";

export interface CopyButtonProps {
  /** What to copy, or a function that returns it (may be async: a secret fetched only when asked for). */
  value: string | (() => string | Promise<string>);
  /** The idle word and the accessible name. Default "Copy". */
  label?: string;
  /** Default "Copied". */
  copiedLabel?: string;
  /** Default "Failed". */
  failedLabel?: string;
  /** Show only the glyph; `label` names the button and shows in a tooltip. */
  iconOnly?: boolean;
  /** "secondary" is a card chip with a hairline ring; "ghost" has no chip until hovered, for dense rows. Default "secondary". */
  variant?: "secondary" | "ghost";
  size?: Exclude<ButtonSize, "lg">;
  /** How long Copied or Failed stays, ms. Default 1800. */
  resetAfter?: number;
  /** Called with the copied text. */
  onCopy?: (text: string) => void;
  /** Called when copying failed. */
  onError?: (error: unknown) => void;
  disabled?: boolean;
  className?: string;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

const CopyGlyph = () => (
  <svg {...S} strokeWidth={1.5} className="size-full">
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.75" />
    <path d="M3.5 10.5a1.5 1.5 0 0 1-1-1.42V4A1.5 1.5 0 0 1 4 2.5h5.08a1.5 1.5 0 0 1 1.42 1" />
  </svg>
);
const CheckGlyph = () => (
  <svg {...S} strokeWidth={1.75} className="size-full">
    <path className="su-m-stroke" pathLength={1} d="M3.25 8.5 6.5 11.5l6.25-6.75" />
  </svg>
);
const AlertGlyph = () => (
  <svg {...S} strokeWidth={1.5} className="size-full">
    <circle cx="8" cy="8" r="6" />
    <path d="M8 5v3.5M8 10.9v.1" />
  </svg>
);

const ICON: Record<NonNullable<CopyButtonProps["size"]>, string> = { xs: "size-3.5", sm: "size-3.5", md: "size-4" };

/**
 * Copies text that is still on its way. Safari and iOS allow a clipboard write only inside the press, and the press
 * is over by the time a fetch answers, so the write starts now with a ClipboardItem that holds the pending text.
 * Without ClipboardItem (or if the browser refuses it), it waits for the text and writes it the usual way.
 */
async function writeLater(pending: Promise<string>): Promise<string> {
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    const blob = pending.then((t) => new Blob([t], { type: "text/plain" }));
    try {
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
      return await pending;
    } catch {
      // If the value itself failed, this rethrows it; otherwise the browser refused the item: try the usual way.
      await pending;
    }
  }
  const text = await pending;
  await writeClipboard(text);
  return text;
}

export function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  failedLabel = "Failed",
  iconOnly = false,
  variant = "secondary",
  size = "sm",
  resetAfter = 1800,
  onCopy,
  onError,
  disabled,
  className,
}: CopyButtonProps) {
  const [state, setState] = useState<CopyState>("idle");
  // Bumped on every result, so a repeat copy replays the check and re-announces.
  const [turn, setTurn] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const run = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    if (disabled || state === "loading") return;
    window.clearTimeout(timer.current);
    const token = ++run.current;
    const settle = (next: "copied" | "failed") => {
      if (token !== run.current) return;
      setState(next);
      setTurn((t) => t + 1);
      timer.current = window.setTimeout(() => setState("idle"), resetAfter);
    };
    try {
      const got = typeof value === "string" ? value : value();
      let text: string;
      if (typeof got === "string") {
        text = got;
        await writeClipboard(text);
      } else {
        setState("loading");
        text = await writeLater(got);
      }
      settle("copied");
      onCopy?.(text);
    } catch (error) {
      settle("failed");
      onError?.(error);
    }
  };

  const word = state === "copied" ? copiedLabel : state === "failed" ? failedLabel : label;
  const glyph: ReactNode = state === "loading" ? <Spinner className="size-full" label="" /> : state === "copied" ? <CheckGlyph /> : state === "failed" ? <AlertGlyph /> : <CopyGlyph />;
  const loading = state === "loading";

  const button = (
    <button
      type="button"
      disabled={disabled}
      aria-label={iconOnly ? label : undefined}
      aria-busy={loading || undefined}
      data-state={state}
      onClick={() => void copy()}
      className={buttonClass(
        variant,
        size,
        iconOnly,
        cn("touch-manipulation", variant === "ghost" && "text-muted-foreground", loading && "cursor-progress", className),
      )}
    >
      <span
        key={`${state}-${turn}`}
        aria-hidden="true"
        data-su-m={state === "copied" ? "draw" : state === "failed" ? "shake" : undefined}
        className={cn(
          "grid flex-none place-items-center",
          ICON[size],
          state === "copied" && "text-emerald-600 dark:text-emerald-400",
          state === "failed" && "text-red-600 dark:text-red-400",
        )}
      >
        {glyph}
      </span>
      {!iconOnly && (
        // Every word sits in one grid cell; the invisible ones hold the widest, so the button never resizes.
        <span aria-hidden="true" className="inline-grid min-w-0 justify-items-start">
          {[label, copiedLabel, failedLabel].map((w) => (
            <span key={w} className="invisible col-start-1 row-start-1 truncate">
              {w}
            </span>
          ))}
          <span key={`${word}-${turn}`} className={cn("col-start-1 row-start-1 truncate", state !== "idle" && "su-m-text")}>
            {word}
          </span>
        </span>
      )}
      {!iconOnly && <span className="sr-only">{label}</span>}
    </button>
  );

  return (
    <>
      <MotionStyle />
      {iconOnly ? <Tooltip content={state === "copied" ? copiedLabel : state === "failed" ? failedLabel : label}>{button}</Tooltip> : button}
      <span role="status" aria-live="polite" className="sr-only">
        {state === "copied" ? `${label}: ${copiedLabel}` : state === "failed" ? `${label}: Could not copy` : ""}
        {/* A zero-width space on alternate turns, so the same result is read again on a repeat. */}
        {turn % 2 ? "\u200b" : ""}
      </span>
    </>
  );
}

export default CopyButton;
