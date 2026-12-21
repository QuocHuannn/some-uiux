"use client";
/** @registry name="invoice-pleat" type="ui" title="Invoice Pleat" description="A row that opens its invoice as paper: a small folded slip leaves the row, grows toward the middle of the screen and unfolds panel by panel in 3D into a readable sheet with Download and Close. Closing folds it back into the row. A modal dialog with a focus trap, Escape and focus return; reduced motion opens it flat at once." */
/* Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/invoice-pleat/index.tsx and fold.ts @dae24ee. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";

export interface InvoiceLine {
  label: string;
  amount: string;
}

export interface InvoicePleatProps {
  /** Invoice number, shown on the sheet and in the dialog name. */
  number: string;
  /** Who issued it. */
  issuer: string;
  /** Issue date as display text. */
  date: string;
  lines: readonly InvoiceLine[];
  total: string;
  /** Stamp on the total. */
  status?: "paid" | "due";
  /** A short line at the foot of the sheet. Defaults to a word on the status. */
  note?: string;
  /** A link to the file; shows a Download button on the open sheet. */
  downloadHref?: string;
  downloadName?: string;
  /** Content of the row that opens it. */
  children?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

/** The fold choreography for one progress value: grow first, then the top panel opens, then the bottom one overlaps it. */
function pose(p: number) {
  return {
    grow: smooth(clamp(p / 0.41)),
    top: 179 * (1 - smooth(clamp((p - 0.37) / 0.46))),
    bottom: -179 * (1 - smooth(clamp((p - 0.48) / 0.52))),
    ink: clamp((p - 0.37) / 0.27),
    veil: clamp(p / 0.45),
  };
}

const OPEN_MS = 740;
const CLOSE_MS = 480;
const SHEET_W = 264;

export function InvoicePleat({ number, issuer, date, lines, total, status = "paid", note, downloadHref, downloadName, children, open: openProp, defaultOpen = false, onOpenChange, className }: InvoicePleatProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  // Mounted while open or folding shut.
  const [shown, setShown] = useState(open);
  const [flat, setFlat] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const slip = useRef<HTMLSpanElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLDivElement | null)[]>([]);
  const shades = useRef<(HTMLDivElement | null)[]>([]);
  const inks = useRef<(HTMLDivElement | null)[]>([]);
  const close = useRef<HTMLButtonElement>(null);
  const progress = useRef(0);
  const frame = useRef(0);
  const titleId = useId();
  const strip = Math.min(128, Math.max(100, 44 + lines.length * 17));

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOwn(next);
    onOpenChange?.(next);
  };

  // Adjusted during render: opening mounts the dialog, closing swaps the flat sheet back to the folding panels.
  if (open && !shown) setShown(true);
  if (!open && flat) setFlat(false);

  // Paint one progress value straight to the DOM: no React render per frame.
  const paint = (p: number, launch: { dx: number; dy: number; sx: number; sy: number }) => {
    const f = pose(p);
    if (body.current) body.current.style.transform = `translate(${launch.dx * (1 - f.grow)}px, ${launch.dy * (1 - f.grow)}px) scale(${launch.sx + (1 - launch.sx) * f.grow}, ${launch.sy + (1 - launch.sy) * f.grow})`;
    if (veil.current) veil.current.style.opacity = String(f.veil);
    const angles = [f.top, 0, f.bottom];
    panels.current.forEach((el, i) => {
      if (el && i !== 1) el.style.transform = `rotateX(${angles[i]}deg)`;
    });
    shades.current.forEach((el, i) => {
      if (el) el.style.opacity = String(Math.min(0.14, Math.abs(angles[i] ?? 0) / 700));
    });
    inks.current.forEach((el) => {
      if (el) el.style.opacity = String(f.ink);
    });
  };

  const launchRef = useRef({ dx: 0, dy: 0, sx: 0.1, sy: 0.15 });

  // Measure where the slip sits in the row and run the fold toward open or shut.
  useLayoutEffect(() => {
    if (!shown) return;
    const run = (to: 0 | 1) => {
      cancelAnimationFrame(frame.current);
      const reduced = prefersReducedMotion();
      const from = progress.current;
      if (reduced || from === to) {
        progress.current = to;
        paint(to, launchRef.current);
        if (to === 1) setFlat(true);
        else setShown(false);
        return;
      }
      const ms = (to ? OPEN_MS : CLOSE_MS) * Math.abs(to - from);
      let last = performance.now();
      let p = from;
      const step = (now: number) => {
        // Capped step, so a hidden tab does not jump to the end.
        const dt = Math.max(0, Math.min(64, now - last));
        last = now;
        // Closing eases out over its own shorter time; opening runs linearly through the pose's own curves.
        p = to ? Math.min(1, p + dt / OPEN_MS) : Math.max(0, p - (dt / CLOSE_MS) * (0.4 + 1.2 * p));
        progress.current = p;
        paint(p, launchRef.current);
        if (p !== to) frame.current = requestAnimationFrame(step);
        else if (to === 1) setFlat(true);
        else setShown(false);
      };
      if (ms > 0) frame.current = requestAnimationFrame(step);
    };
    if (open) {
      const s = slip.current?.getBoundingClientRect();
      if (s && progress.current === 0) {
        const w = Math.min(SHEET_W, window.innerWidth - 32);
        launchRef.current = { dx: s.left + s.width / 2 - window.innerWidth / 2, dy: s.top + s.height / 2 - window.innerHeight / 2, sx: s.width / w, sy: s.height / strip };
      }
      paint(progress.current, launchRef.current);
      run(1);
    } else run(0);
    return () => cancelAnimationFrame(frame.current);
    // paint reads refs only; strip changes re-measure on the next open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, shown]);

  // Focus: into the dialog on open, back to the row when it has folded away.
  // The buttons are inert while the paper folds, so the dialog itself holds focus until the sheet lies flat.
  useEffect(() => {
    if (open && shown) dialog.current?.focus({ preventScroll: true });
  }, [open, shown]);
  useEffect(() => {
    if (flat && dialog.current?.contains(document.activeElement)) close.current?.focus({ preventScroll: true });
  }, [flat]);
  const wasShown = useRef(false);
  useEffect(() => {
    if (wasShown.current && !shown) trigger.current?.focus({ preventScroll: true });
    wasShown.current = shown;
  }, [shown]);

  // No page scroll behind the sheet; the scrollbar's gap is kept so the page does not shift sideways.
  useEffect(() => {
    if (!shown) return;
    const html = document.documentElement;
    const prev = { overflow: html.style.overflow, paddingRight: html.style.paddingRight };
    const gap = window.innerWidth - html.clientWidth;
    html.style.overflow = "hidden";
    if (gap > 0) html.style.paddingRight = `${gap}px`;
    return () => {
      html.style.overflow = prev.overflow;
      html.style.paddingRight = prev.paddingRight;
    };
  }, [shown]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      setOpen(false);
      return;
    }
    if (e.key !== "Tab") return;
    const items = [...(dialog.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? [])].filter((el) => !el.closest("[inert]"));
    // While the paper folds the buttons are inert: the dialog keeps focus instead of letting Tab reach the page.
    if (!items.length) return e.preventDefault();
    const first = items[0]!;
    const last = items.at(-1)!;
    const at = items.indexOf(document.activeElement as HTMLElement);
    if (e.shiftKey && at <= 0) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (at < 0 || at === items.length - 1)) {
      e.preventDefault();
      first.focus();
    }
  };

  const stamp = status === "paid" ? "border-emerald-700/70 text-emerald-700 dark:border-emerald-400/70 dark:text-emerald-400" : "border-amber-700/70 text-amber-700 dark:border-amber-400/70 dark:text-amber-400";

  const sheet = (
    <div className="grid w-full px-5 text-[12px]" style={{ gridTemplateRows: `repeat(3, ${strip}px)`, height: strip * 3 }}>
      <div className="flex flex-col justify-center border-b border-current/15">
        <div className="flex items-start justify-between gap-3">
          <span className="text-[22px] font-semibold leading-none tracking-tight">Invoice</span>
          <span className="pt-1 text-[11px] tabular-nums opacity-70">{number}</span>
        </div>
        <div className="mt-2.5 flex justify-between gap-3 text-[11px] opacity-75">
          <span className="truncate">{issuer}</span>
          <span className="flex-none">{date}</span>
        </div>
      </div>
      <div className="grid content-center gap-1.5">
        {lines.map((l) => (
          <div key={l.label} className="flex justify-between gap-3">
            <span className="truncate">{l.label}</span>
            <span className="flex-none tabular-nums">{l.amount}</span>
          </div>
        ))}
      </div>
      <div className="grid content-between pb-4">
        <div className="flex items-center justify-between gap-3 border-t border-current/20 pt-3 font-semibold">
          <span>{status === "paid" ? "Total paid" : "Total due"}</span>
          <span className={cn("-rotate-6 rounded-[50%] border-[1.5px] px-2.5 py-1 tabular-nums", stamp)}>{total}</span>
        </div>
        <p className="text-[11px] opacity-60">{note ?? (status === "paid" ? "Paid in full. Thank you." : "Awaiting payment.")}</p>
      </div>
    </div>
  );

  const paper = "bg-[color-mix(in_oklch,var(--card)_95%,var(--chart-4))] text-card-foreground";

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={cn("flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2.5 text-start text-[13.5px] transition-colors duration-(--su-dur) hover:bg-muted", focusRing, className)}
      >
        <span className="min-w-0 flex-1 truncate">{children ?? `Invoice ${number}`}</span>
        {/* The folded slip the sheet launches from and folds back into. */}
        <span ref={slip} aria-hidden="true" className={cn("relative h-3.5 w-7 flex-none rounded-[3px] border border-border shadow-[0_1px_1px_rgb(0_0_0/0.06)]", paper, shown && "invisible")}>
          <span className="absolute inset-x-1 top-1/2 h-px bg-current/20" />
        </span>
      </button>
      {shown
        ? createPortal(
            <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} onKeyDown={onKey} className="fixed inset-0 z-50 outline-none grid place-items-center p-4 [perspective:800px]">
              <div ref={veil} aria-hidden="true" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/40 opacity-0 dark:bg-black/60" />
              <div ref={body} className="relative grid [transform-style:preserve-3d] will-change-transform" style={{ width: `min(${SHEET_W}px, calc(100vw - 32px))`, height: strip }}>
                {/* The folding paper: three panels of the same sheet, each showing its own third. Decorative. */}
                <div aria-hidden="true" inert className={cn("absolute inset-0 [transform-style:preserve-3d]", flat && "invisible")}>
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      ref={(el) => {
                        panels.current[i] = el;
                      }}
                      className="absolute inset-x-0 [transform-style:preserve-3d]"
                      style={{ height: strip, top: (i - 1) * strip, transformOrigin: i === 0 ? "50% 100%" : "50% 0%" }}
                    >
                      <div className={cn("absolute inset-0 overflow-hidden [backface-visibility:hidden]", paper, i === 0 && "rounded-t-[4px]", i === 2 && "rounded-b-[4px]")}>
                        <div
                          ref={(el) => {
                            inks.current[i] = el;
                          }}
                          style={{ transform: `translateY(${-i * strip}px)`, opacity: 0 }}
                        >
                          {sheet}
                        </div>
                        <div
                          ref={(el) => {
                            shades.current[i] = el;
                          }}
                          className="absolute inset-0 bg-black opacity-0"
                        />
                      </div>
                      {i !== 1 ? <div className={cn("absolute inset-0 [backface-visibility:hidden] [transform:rotateX(180deg)]", paper, "brightness-95", i === 0 ? "rounded-t-[4px]" : "rounded-b-[4px]")} /> : null}
                    </div>
                  ))}
                </div>
                {/* The real sheet, readable and selectable, once the paper lies flat. */}
                <div className={cn("absolute inset-x-0 rounded-[4px] shadow-[0_12px_32px_rgb(0_0_0/0.18)]", paper, !flat && "invisible")} style={{ top: -strip, height: strip * 3 }}>
                  <h2 id={titleId} className="sr-only">
                    Invoice {number} from {issuer}
                  </h2>
                  {sheet}
                </div>
                <div className={cn("absolute inset-x-0 flex justify-center gap-2 transition-opacity duration-(--su-dur) ease-(--su-ease-out)", flat ? "opacity-100" : "pointer-events-none opacity-0")} style={{ top: strip * 2 + 12 }} inert={!flat || undefined}>
                  {downloadHref ? (
                    <a href={downloadHref} download={downloadName ?? `${number}.pdf`} className={cn("inline-flex h-9 items-center gap-1.5 rounded-full bg-card px-3.5 text-[12.5px] font-medium text-foreground shadow-sm", focusRing)}>
                      <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M6 1.8v6.4M3.2 5.6 6 8.4l2.8-2.8M2 10.4h8" />
                      </svg>
                      Download
                    </a>
                  ) : null}
                  <button ref={close} type="button" onClick={() => setOpen(false)} className={cn("inline-flex h-9 items-center rounded-full bg-card px-3.5 text-[12.5px] font-medium text-foreground shadow-sm", focusRing)}>
                    Close
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

export default InvoicePleat;
