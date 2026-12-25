"use client";
/** @registry name="progress-submit" type="ui" title="Progress Submit" description="A submit button that fills up as its form does: two of four done is half a fill, with the label turning over at the edge. Pressed early it goes to the next thing to fill in; pressed when full it sends, and shows working, sent or failed in place." */
/* Adapted from Malay146/uibrik (MIT, Copyright (c) 2026 uibrik) components/progress-submit/progress-submit.tsx at 5752467.
   Rewritten for some-uiux: takes the list of steps instead of a number, so it can say what is missing and go there (shared
   with blocked-button), runs the submit itself, and has a failed state. */

import { useEffect, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { joinHandlers, useBlockers, type Blocker } from "../blocked-button/use-blockers";
import { buttonClass, type ButtonSize } from "../button";
import { Spinner } from "../spinner";

export interface SubmitStep extends Blocker {
  done: boolean;
}

export type SubmitState = "idle" | "working" | "done" | "failed";

export interface ProgressSubmitProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "disabled"> {
  /** Everything the form needs, in order: whether it is there, what to say when it is not, and the control to go to. */
  steps: readonly SubmitStep[];
  /** The label. */
  children: ReactNode;
  /** Sends the form. Return the promise: false or a rejection shows `failedLabel`. Leave it out to let the form submit natively. */
  onAction?: () => unknown;
  /** The state, when the sending happens elsewhere. */
  state?: SubmitState;
  onStateChange?: (state: SubmitState) => void;
  workingLabel?: ReactNode;
  doneLabel?: ReactNode;
  failedLabel?: ReactNode;
  size?: ButtonSize;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Arrow = () => (
  <svg {...S}>
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);
const Check = () => (
  <svg {...S} data-su-m="draw">
    <path className="su-m-stroke" pathLength={1} d="M3.5 8.5 6.5 11.5 12.5 5" />
  </svg>
);

/**
 * The fill counts finished steps. The label is drawn twice, quiet on the track and inverted on the fill, and both are cut
 * at the same edge. The button never disables itself, so focus stays on it from the first press to the result.
 */
export function ProgressSubmit({
  steps,
  children,
  onAction,
  state: stateProp,
  onStateChange,
  workingLabel = "Sending…",
  doneLabel = "Sent",
  failedLabel = "That didn’t send. Try again",
  size = "lg",
  type = "submit",
  className,
  onClick,
  "aria-describedby": describedBy,
  ...rest
}: ProgressSubmitProps) {
  const [own, setOwn] = useState<SubmitState>("idle");
  const state = stateProp ?? own;
  const set = (s: SubmitState) => {
    if (stateProp === undefined) setOwn(s);
    onStateChange?.(s);
  };
  const done = steps.filter((s) => s.done).length;
  const { blocked, attempt, controlProps, hint } = useBlockers({ blockers: steps.map((s) => !s.done && s), describe: `${done} of ${steps.length} filled in.`, readyText: "Everything is filled in" });
  const button = controlProps.ref;
  const busy = state === "working" || state === "done";
  // While it is sending, and after, the form may already have been cleared: the fill stays full.
  const share = busy || !steps.length ? 1 : done / steps.length;

  // Someone who goes on typing after the result has a new form to send, so the old result goes away.
  const settled = state === "done" || state === "failed";
  useEffect(() => {
    const form = button.current?.form;
    if (!settled || !form || stateProp !== undefined) return;
    const back = () => {
      setOwn("idle");
      onStateChange?.("idle");
    };
    // Choices built from buttons send no input event, and their arrow keys no click either.
    const choice = (e: Event) => {
      if (e instanceof KeyboardEvent && !/^(Arrow|Home$|End$|Page| $)/.test(e.key)) return;
      if ((e.target as Element).closest("[role=radio], [role=checkbox], [role=switch], [role=option], [role=slider]")) back();
    };
    form.addEventListener("input", back);
    form.addEventListener("click", choice);
    form.addEventListener("keydown", choice);
    return () => {
      form.removeEventListener("input", back);
      form.removeEventListener("click", choice);
      form.removeEventListener("keydown", choice);
    };
  }, [settled, stateProp, onStateChange, button]);

  const run = async () => {
    set("working");
    let ok = true;
    try {
      ok = (await onAction?.()) !== false;
    } catch {
      ok = false;
    }
    set(ok ? "done" : "failed");
  };

  const shown: SubmitState = blocked && state === "failed" ? "idle" : state;
  const faces: [SubmitState, ReactNode][] = [
    ["idle", children],
    ["working", workingLabel],
    ["done", doneLabel],
    ["failed", failedLabel],
  ];
  const face = (
    <>
      <span className="grid min-w-0">
        {faces.map(([key, label]) => (
          // Every label in one cell: the button is as wide as the longest and never shifts.
          <span key={key} aria-hidden={key !== shown || undefined} className={cn("col-start-1 row-start-1 truncate text-center", key === shown ? shown !== "idle" && "su-m-text" : "invisible")}>
            {label}
          </span>
        ))}
      </span>
      <span aria-hidden="true" className="absolute inset-y-0 end-3 grid min-w-5 place-items-center justify-items-end text-[12px] font-normal tabular-nums [&_svg]:size-4">
        {state === "working" ? <Spinner label="" /> : state === "done" ? <Check /> : blocked ? `${done}/${steps.length}` : <span className="su-m-text"><Arrow /></span>}
      </span>
    </>
  );
  const layer = "flex size-full items-center justify-center px-11";

  return (
    <>
      <MotionStyle />
      <button
        type={type}
        data-slot="progress-submit"
        data-state={blocked && !busy ? "filling" : state}
        {...rest}
        {...controlProps}
        {...joinHandlers(rest, controlProps)}
        aria-describedby={busy ? describedBy : [describedBy, controlProps["aria-describedby"]].filter(Boolean).join(" ") || undefined}
        aria-disabled={blocked || busy || undefined}
        aria-busy={state === "working" || undefined}
        onClick={(e) => {
          if (busy || attempt()) return e.preventDefault();
          onClick?.(e);
          if (!onAction || e.defaultPrevented) return;
          e.preventDefault();
          // The browser's own checks (an e-mail without an @) still come first.
          const form = e.currentTarget.form;
          if (form && !form.noValidate && !form.reportValidity()) return;
          void run();
        }}
        style={{ ...rest.style, "--su-rest": `${((1 - share) * 100).toFixed(2)}%` } as CSSProperties}
        className={buttonClass("secondary", size, false, cn("relative w-full bg-muted px-0 text-muted-foreground shadow-none not-disabled:hover:bg-muted dark:bg-muted", blocked && !busy && "cursor-help", state === "working" && "cursor-progress", state === "done" && "cursor-default", className))}
      >
        <span className={layer}>{face}</span>
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-0 bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none",
            "[clip-path:inset(0_var(--su-rest)_0_0)] rtl:[clip-path:inset(0_0_0_var(--su-rest))]",
            "transition-[clip-path] duration-(--su-dur-travel,420ms) ease-(--su-ease-out) motion-reduce:transition-none",
          )}
        >
          <span className={layer}>{face}</span>
        </span>
      </button>
      {hint}
      <span role="status" className="sr-only">
        {shown === "working" ? "Sending" : shown === "done" ? (typeof doneLabel === "string" ? doneLabel : "Sent") : shown === "failed" ? (typeof failedLabel === "string" ? failedLabel : "That didn’t send") : ""}
      </span>
    </>
  );
}

export default ProgressSubmit;
