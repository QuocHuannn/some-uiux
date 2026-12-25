"use client";
/** @registry name="stack-trace" type="ui" title="Stack Trace" description="An error and its stack, parsed: the error type and message, the frame where it was thrown, your frames as links to file and line, library frames folded, copy." */
// Adapted from shadcn-ui/ui (MIT, © 2023 shadcn) apps/v4/examples/radix/stack-trace-frames.tsx @4057453.

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { frameLocation, parseStack, type ParsedStack, type StackFrame } from "./stack-trace-parse";

export type { ParsedStack, StackFrame } from "./stack-trace-parse";
export { frameLocation, isInternalFile, parseFrame, parseStack } from "./stack-trace-parse";

export interface StackTraceProps {
  /** The trace as printed (Node, a browser, or a Python Traceback). Or pass `parsed`. */
  trace?: string;
  parsed?: ParsedStack;
  /** Open state (controlled). */
  open?: boolean;
  /** Default true. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Library and runtime frames: "fold" each run behind a row (default), "show" them dimmed, or "hide" them. */
  internal?: "fold" | "show" | "hide";
  /** Makes each frame with a file a link, e.g. to your editor or the repo at that line. */
  frameHref?: (frame: StackFrame) => string | undefined;
  /** Makes each frame with a file a button (when there is no `frameHref`). */
  onFrameClick?: (frame: StackFrame) => void;
  /** Show the Copy button. Default true. */
  copy?: boolean;
  onCopy?: (trace: string) => void;
  /** Cap the frames at this height and scroll inside. */
  maxHeight?: number | string;
  /** Extra controls in the header, after Copy (e.g. "Ask the agent to fix"). */
  actions?: ReactNode;
  className?: string;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const ErrorIcon = () => (
  <svg {...S} className="size-4">
    <circle cx="8" cy="8" r="6" />
    <path d="M8 4.9v3.5" />
    <circle cx="8" cy="10.9" r=".2" fill="currentColor" strokeWidth="1.2" />
  </svg>
);
const CopyIcon = () => (
  <svg {...S}>
    <rect x="5.25" y="5.25" width="8" height="8" rx="1.75" />
    <path d="M10.75 5.25V4A1.75 1.75 0 0 0 9 2.25H4A1.75 1.75 0 0 0 2.25 4v5A1.75 1.75 0 0 0 4 10.75h1.25" />
  </svg>
);
const CheckIcon = () => (
  <svg {...S}>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const Chevron = ({ open, className }: { open: boolean; className?: string }) => (
  <svg {...S} className={cn("size-3.5 flex-none text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-inout) motion-reduce:transition-none", open && "rotate-90", className)}>
    <path d="m6 4 4 4-4 4" />
  </svg>
);
const Layers = () => (
  <svg {...S} className="size-3.5">
    <path d="m8 2.5 5.5 2.75L8 8 2.5 5.25 8 2.5Z" />
    <path d="m2.5 8.1 5.5 2.75 5.5-2.75M2.5 10.85 8 13.6l5.5-2.75" />
  </svg>
);

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

type Piece = { kind: "frame"; frame: StackFrame; index: number } | { kind: "fold"; frames: { frame: StackFrame; index: number }[]; start: number };

/** Runs of library frames become one fold; your frames stay rows. */
function piecesOf(frames: StackFrame[], internal: "fold" | "show" | "hide"): Piece[] {
  const out: Piece[] = [];
  frames.forEach((frame, index) => {
    if (!frame.internal || internal === "show") return void out.push({ kind: "frame", frame, index });
    if (internal === "hide") return;
    const last = out[out.length - 1];
    if (last?.kind === "fold") last.frames.push({ frame, index });
    else out.push({ kind: "fold", frames: [{ frame, index }], start: index });
  });
  return out;
}

function FrameRow({ frame, origin, flavor, href, onClick }: { frame: StackFrame; origin: boolean; flavor: ParsedStack["flavor"]; href?: string; onClick?: () => void }) {
  const where = frame.file ? frameLocation(frame) : null;
  const loc = where && (
    <span className={cn("min-w-0 font-mono text-[12px] break-all", frame.internal ? "text-muted-foreground/80" : "text-muted-foreground")}>
      {where}
    </span>
  );
  const linkClass = cn("min-w-0 rounded-[4px] text-left underline decoration-border decoration-dotted underline-offset-[3px] hover:text-foreground hover:decoration-current", focusRing);
  return (
    <li data-origin={origin || undefined} className={cn("relative px-3 py-1.5 @[30rem]:px-4", origin && "bg-red-500/[0.06] dark:bg-red-400/[0.08]")}>
      {origin && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 bg-red-600 dark:bg-red-400" />}
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className={cn("font-mono text-[12.5px]", frame.internal ? "text-muted-foreground" : "font-medium text-foreground")}>
          {frame.async && <span className="font-normal text-muted-foreground">async </span>}
          {frame.fn ?? (flavor === "python" ? "<module>" : "<anonymous>")}
        </span>
        {loc &&
          (href ? (
            <a href={href} className={linkClass}>
              {loc}
            </a>
          ) : onClick ? (
            <button type="button" onClick={onClick} className={cn(linkClass, "cursor-pointer")}>
              {loc}
            </button>
          ) : (
            loc
          ))}
        {origin && <span className="text-[11.5px] font-medium text-red-700 dark:text-red-300">Thrown here</span>}
      </div>
      {frame.code && <pre dir="ltr" className="m-0 mt-1 overflow-x-auto font-mono text-[12px] leading-[1.6] whitespace-pre text-foreground/80">{frame.code}</pre>}
    </li>
  );
}

function LibraryFold({ frames, children }: { frames: StackFrame[]; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className={cn("flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-left text-[12.5px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.04] hover:text-foreground @[30rem]:px-4", focusRing, "focus-visible:-outline-offset-2")}
      >
        <Chevron open={open} />
        <Layers />
        {plural(frames.length, "library frame")}
      </button>
      <Fold open={open}>
        <ol id={id} className="m-0 list-none p-0 [&>li]:pl-9 @[30rem]:[&>li]:pl-10">
          {children}
        </ol>
      </Fold>
    </li>
  );
}

/**
 * An error and its stack, parsed. The header names the error and where it was thrown; it folds open to the frames: yours
 * as rows (links when you pass `frameHref` or `onFrameClick`), runs of library frames folded behind one row each.
 */
export function StackTrace({ trace = "", parsed: parsedProp, open: openProp, defaultOpen = true, onOpenChange, internal = "fold", frameHref, onFrameClick, copy = true, onCopy, maxHeight, actions, className }: StackTraceProps) {
  const parsed = useMemo(() => parsedProp ?? parseStack(trace), [parsedProp, trace]);
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setOwn(v);
    onOpenChange?.(v);
  };
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const bodyId = useId();

  const { type, code, message, frames, origin, flavor } = parsed;
  const top = origin >= 0 ? frames[origin] : undefined;
  const hidden = internal === "hide" ? frames.filter((f) => f.internal).length : 0;
  const pieces = piecesOf(frames, internal);
  const longMessage = message.includes("\n") || message.length > 140;
  const toggles = frames.length > 0;
  const Head = toggles ? "button" : "div";
  const text = trace || [type ? `${type}${code ? ` [${code}]` : ""}: ${message}` : message, ...frames.map((f) => f.raw)].join("\n");

  const row = (frame: StackFrame, index: number) => {
    const href = frame.file ? frameHref?.(frame) : undefined;
    return <FrameRow key={index} frame={frame} origin={index === origin} flavor={flavor} href={href} onClick={!href && frame.file && onFrameClick ? () => onFrameClick(frame) : undefined} />;
  };

  return (
    <section data-slot="stack-trace" aria-label={type ? `${type} stack trace` : "Stack trace"} className={cn("@container min-w-0 overflow-hidden rounded-[14px] border border-border bg-card text-card-foreground", className)}>
      <MotionStyle />
      <div className="flex items-start gap-1 py-1.5 pr-1.5 pl-1">
        <Head
          {...(toggles ? { type: "button" as const, "aria-expanded": open, "aria-controls": open ? bodyId : undefined, onClick: () => setOpen(!open) } : {})}
          className={cn("flex min-w-0 flex-1 items-start gap-2.5 rounded-[10px] px-2 py-1.5 text-left @[30rem]:px-3", toggles && "cursor-pointer transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.04]", toggles && focusRing)}
        >
          <span className="mt-0.5 flex flex-none text-red-600 dark:text-red-400">
            <ErrorIcon />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className={cn("text-[13.5px] leading-snug break-words text-foreground", longMessage && "line-clamp-2")}>
              {type && <span className="mr-1.5 font-mono font-semibold whitespace-nowrap text-red-700 dark:text-red-300">{type}</span>}
              {code && <span className="mr-1.5 rounded-[5px] bg-foreground/[0.06] px-1 py-px font-mono text-[11.5px] whitespace-nowrap text-muted-foreground">{code}</span>}
              {message || (type ? "" : "Error")}
            </span>
            {frames.length > 0 && (
              <span className="flex min-w-0 items-center gap-x-2 text-[12.5px] text-muted-foreground">
                {top?.file ? (
                  <span className="min-w-0 truncate font-mono text-[12px]">
                    {top.fn ? `${top.fn} · ` : ""}
                    {frameLocation(top)}
                  </span>
                ) : null}
                {top?.file && <span aria-hidden="true" className="flex-none">·</span>}
                <span className="flex-none">{plural(frames.length, "frame")}</span>
              </span>
            )}
          </span>
          {toggles && <Chevron open={open} className="mt-1" />}
        </Head>
        {(copy || actions) && (
          <div className="flex flex-none items-center gap-0.5 pt-1">
            {copy && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await writeClipboard(text);
                  } catch {
                    return;
                  }
                  onCopy?.(text);
                  setCopied(true);
                  clearTimeout(timer.current);
                  timer.current = setTimeout(() => setCopied(false), 1600);
                }}
                aria-label={copied ? "Copied to clipboard" : "Copy stack trace"}
                className={cn("inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[8px] px-2 text-[12.5px] font-medium text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.06] hover:text-foreground pointer-coarse:h-9 [&_svg]:size-3.5", focusRing)}
              >
                {copied ? <CheckIcon /> : <CopyIcon />}
                <span className="hidden min-w-[2.9rem] text-left sm:inline">{copied ? "Copied" : "Copy"}</span>
              </button>
            )}
            {actions}
            <span role="status" aria-live="polite" className="sr-only">
              {copied ? "Stack trace copied to clipboard" : ""}
            </span>
          </div>
        )}
      </div>
      {frames.length > 0 && (
        <Fold open={open}>
          <div id={bodyId} className="border-t border-border">
            {longMessage && <p className="m-0 border-b border-border px-3 py-2.5 font-mono text-[12.5px] leading-[1.6] break-words whitespace-pre-wrap text-foreground @[30rem]:px-4">{message}</p>}
            <div style={maxHeight === undefined ? undefined : { maxHeight }} className={cn(maxHeight !== undefined && "overflow-y-auto")}>
              <ol aria-label="Frames, where it was thrown first" className="m-0 list-none py-1.5 pl-0">
                {pieces.map((p) =>
                  p.kind === "frame" ? (
                    row(p.frame, p.index)
                  ) : (
                    <LibraryFold key={`fold-${p.start}`} frames={p.frames.map((f) => f.frame)}>
                      {p.frames.map((f) => row(f.frame, f.index))}
                    </LibraryFold>
                  ),
                )}
              </ol>
              {hidden > 0 && <p className="m-0 border-t border-border px-3 py-2 text-[12px] text-muted-foreground @[30rem]:px-4">{plural(hidden, "library frame")} hidden</p>}
            </div>
          </div>
        </Fold>
      )}
    </section>
  );
}
