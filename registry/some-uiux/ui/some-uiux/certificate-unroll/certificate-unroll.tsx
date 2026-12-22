"use client";
/** @registry name="certificate-unroll" type="ui" title="Certificate Unroll" description="A certificate that arrives rolled up under a ribbon and opens from the middle: two rolls part, the sheet lies flat between them and the seal lands last. The engraved border and seal are drawn to fit any size, long names scale down, and it rolls up again." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/certificate-stack at dae24ee. */

import { useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { bandPaths, rosettePaths } from "./certificate-lines";

export interface CertificateSignature {
  name: string;
  /** "Course lead". */
  role?: string;
  /** A drawn signature over the name. */
  mark?: ReactNode;
}

export interface CertificateUnrollProps {
  /** Who it is made out to. */
  recipient: string;
  /** What it certifies: "Letterpress, level two". */
  title: string;
  /** Who gives it. */
  issuer: string;
  /** The line before the name. Default "This certifies that". */
  lead?: string;
  /** A sentence or two under the title. */
  body?: ReactNode;
  /** The date as it should read. */
  date?: string;
  /** Under the date. Default "Date". */
  dateLabel?: string;
  /** Number or code to check it by. */
  serial?: string;
  signatures?: readonly CertificateSignature[];
  /** Over the middle of the engraved seal. Default: a check. */
  seal?: ReactNode;
  open?: boolean;
  /** Default false: it starts rolled up. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Words on the button. Default "Open the certificate" and "Roll it up". */
  openLabel?: string;
  closeLabel?: string;
  /** Your own buttons beside it, such as Download. */
  actions?: ReactNode;
  className?: string;
}

const INK = "var(--su-accent, var(--chart-1, oklch(0.585 0.2 277)))";
/** The engraved band runs this far inside the sheet's edge. */
const INSET = 18;
const CORNER = 13;

/** The engraved seal: a fine rosette with a plain middle for the glyph. */
function Seal({ children, className }: { children?: ReactNode; className?: string }) {
  const outer = useMemo(() => rosettePaths({ radius: 38, amp: 6, petals: 24, strands: 4 }), []);
  const inner = useMemo(() => rosettePaths({ radius: 27, amp: 6.5, petals: 9, strands: 7 }), []);
  return (
    <span aria-hidden="true" className={cn("relative grid size-24 flex-none place-items-center", className)} style={{ color: LINE }}>
      <svg viewBox="-48 -48 96 96" fill="none" stroke="currentColor" strokeWidth="0.7" className="absolute inset-0 size-full">
        <circle r="45.5" fill="var(--su-paper)" stroke="none" />
        {outer.map((d, i) => (
          <path key={`o${i}`} d={d} />
        ))}
        {inner.map((d, i) => (
          <path key={`i${i}`} d={d} opacity="0.75" />
        ))}
        <circle r="17" fill={INK} stroke="none" />
      </svg>
      <span className="relative grid size-8 place-items-center text-[13px] font-semibold text-white [&_svg]:size-5">
        {children ?? (
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m5 10.5 3.4 3.4L15.2 7" />
          </svg>
        )}
      </span>
    </span>
  );
}

/** Four bands and four corner rosettes round a sheet of any size. */
function Border({ w, h }: { w: number; h: number }) {
  const across = useMemo(() => bandPaths(Math.max(20, w - 2 * (INSET + CORNER))), [w]);
  const down = useMemo(() => bandPaths(Math.max(20, h - 2 * (INSET + CORNER))), [h]);
  const corner = useMemo(() => rosettePaths({ radius: 7.5, amp: 5, petals: 8, strands: 4 }), []);
  const far = INSET + CORNER;
  return (
    <svg aria-hidden="true" width={w} height={h} className="absolute inset-0" fill="none" stroke="currentColor" strokeWidth="0.6" style={{ color: LINE }}>
      <rect x="7.5" y="7.5" width={Math.max(0, w - 15)} height={Math.max(0, h - 15)} strokeWidth="1" opacity="0.5" />
      <g opacity="0.7">
        {[INSET, h - INSET].map((y) => (
          <g key={y} transform={`translate(${far} ${y})`}>
            {across.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        ))}
        {[INSET, w - INSET].map((x) => (
          <g key={x} transform={`translate(${x} ${far}) rotate(90)`}>
            {down.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        ))}
        {[INSET, w - INSET].flatMap((x) =>
          [INSET, h - INSET].map((y) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
              {corner.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>
          )),
        )}
      </g>
    </svg>
  );
}

const RUN = "duration-900 ease-(--su-ease-inout) motion-reduce:transition-none";
/** A shade off the card in light, a clear step lighter than it in dark, so the sheet and the rolls stand off the page. */
const PAPER = "var(--su-paper)";
const THEME = "[--su-paper:color-mix(in_oklab,var(--card)_97%,var(--foreground))] dark:[--su-paper:color-mix(in_oklab,var(--card)_86%,var(--foreground))] [--su-shade:rgb(0_0_0/0.3)] [--su-shine:rgb(255_255_255/0.5)] dark:[--su-shade:rgb(0_0_0/0.4)] dark:[--su-shine:rgb(255_255_255/0.16)] [--su-line:var(--su-accent,var(--chart-1,oklch(0.585_0.2_277)))] dark:[--su-line:color-mix(in_oklab,var(--su-accent,var(--chart-1,oklch(0.585_0.2_277)))_62%,white)]";
const LINE = "var(--su-line)";
const ROLL = "linear-gradient(to bottom, var(--su-shade), transparent 24%, var(--su-shine) 42%, transparent 62%, var(--su-shade))";

/** On paper the sheet is flat whatever the screen shows, with its colours. */
const FLAT = "print:visible! print:[clip-path:none]! print:transition-none! print:break-inside-avoid print:[print-color-adjust:exact]";

/**
 * One roll. Its carrier is as tall as the sheet and slides by half of it, so the roll and the edge of the clipped
 * paper move by the same share at the same time, whatever the size.
 */
function Roll({ edge, open }: { edge: "top" | "bottom"; open: boolean }) {
  return (
    <span aria-hidden="true" className={cn("pointer-events-none absolute -inset-x-1 inset-y-0 transition-transform print:hidden", RUN, !open && (edge === "top" ? "translate-y-1/2" : "-translate-y-1/2"))}>
      <span
        className={cn("absolute inset-x-0 h-9 rounded-[3px/14px] transition-[scale,opacity]", edge === "top" ? "bottom-[calc(100%-6px)] origin-bottom" : "top-[calc(100%-6px)] origin-top", open ? "scale-y-25 opacity-0" : "opacity-100", "motion-reduce:transition-none")}
        style={{
          background: `${ROLL}, ${PAPER}`,
          boxShadow: "0 3px 8px -2px rgb(0 0 0 / 0.28), inset 3px 0 2px -2px rgb(0 0 0 / 0.35), inset -3px 0 2px -2px rgb(0 0 0 / 0.35)",
          // It thins out all the way and goes at the very end; rolling up, it is there from the first frame.
          transitionDuration: open ? "900ms, 140ms" : "900ms, 60ms",
          transitionDelay: open ? "0ms, 760ms" : "0ms, 0ms",
          transitionTimingFunction: "var(--su-ease-inout)",
        }}
      />
    </span>
  );
}

/**
 * CertificateUnroll: a disclosure in the shape of a scroll. The sheet keeps its place on the page rolled or flat, so
 * nothing below it moves.
 */
export function CertificateUnroll({ recipient, title, issuer, lead = "This certifies that", body, date, dateLabel = "Date", serial, signatures = [], seal, open: openProp, defaultOpen = false, onOpenChange, openLabel = "Open the certificate", closeLabel = "Roll it up", actions, className }: CertificateUnrollProps) {
  const uid = useId();
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const sheet = useRef<HTMLElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = sheet.current;
    if (!el) return;
    const read = () => setSize((s) => (s && s.w === el.offsetWidth && s.h === el.offsetHeight ? s : { w: el.offsetWidth, h: el.offsetHeight }));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const toggle = () => {
    if (openProp === undefined) setOwn(!open);
    onOpenChange?.(!open);
  };
  // The name fills the line without breaking inside a word: longer names are set smaller.
  const longest = Math.max(...recipient.split(/\s+/).map((w) => w.length), recipient.length / 2);
  const nameSize = `clamp(1.5rem, ${Math.min(9.5, 92 / Math.max(9, longest)).toFixed(2)}cqi, 3.5rem)`;

  return (
    <div className={cn("@container w-full", THEME, className)}>
      <div className="relative isolate">
        <div className="drop-shadow-[0_6px_14px_rgb(0_0_0/0.10)] dark:drop-shadow-[0_8px_18px_rgb(0_0_0/0.45)]">
          <article
            ref={sheet}
            id={`${uid}-sheet`}
            aria-labelledby={`${uid}-title`}
            inert={!open || undefined}
            className={cn("relative transition-[clip-path,visibility]", RUN, open ? "visible" : "invisible", FLAT)}
            style={{ background: PAPER, clipPath: open ? "inset(0% 0% 0% 0%)" : "inset(50% 0% 50% 0%)" }}
          >
            {size ? <Border w={size.w} h={size.h} /> : null}
            <div className="relative flex min-h-[380px] flex-col px-10 pt-11 pb-10 text-foreground @lg:min-h-[420px] @lg:px-16 @lg:pt-14 @lg:pb-12">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-[12.5px] leading-5">
                <p className="font-medium">{issuer}</p>
                {serial ? (
                  <p className="font-mono text-[12px] text-muted-foreground">
                    <bdi>{serial}</bdi>
                  </p>
                ) : null}
              </div>
              <p className="mt-9 text-[14px] text-muted-foreground @lg:mt-12">{lead}</p>
              <p className="mt-1.5 leading-[1.06] font-semibold tracking-[-0.025em] text-balance [overflow-wrap:anywhere]" style={{ fontSize: nameSize }}>
                {recipient}
              </p>
              <h3 id={`${uid}-title`} className="mt-5 text-[18px] leading-6 font-medium text-balance @lg:text-[20px] @lg:leading-7">
                {title}
              </h3>
              {body ? <div className="mt-1.5 max-w-[46ch] text-[13.5px] leading-[21px] text-pretty text-muted-foreground">{body}</div> : null}
              <div className="mt-auto flex items-end justify-between gap-5 pt-8">
                <dl className="flex min-w-0 flex-wrap gap-x-8 gap-y-4 text-[13px] leading-[18px]">
                  {signatures.map((s) => (
                    <div key={s.name} className="flex min-w-28 flex-col justify-end">
                      {s.mark ? (
                        <span aria-hidden="true" className="mb-1 block h-8 [&_svg]:h-full">
                          {s.mark}
                        </span>
                      ) : null}
                      <dt className="border-t border-foreground/25 pt-1.5 font-medium"><bdi>{s.name}</bdi></dt>
                      {s.role ? <dd className="m-0 text-muted-foreground">{s.role}</dd> : null}
                    </div>
                  ))}
                  {date ? (
                    <div className="flex min-w-24 flex-col justify-end">
                      <dt className="border-t border-foreground/25 pt-1.5 font-medium"><bdi>{date}</bdi></dt>
                      <dd className="m-0 text-muted-foreground">{dateLabel}</dd>
                    </div>
                  ) : null}
                </dl>
                <span
                  className={cn("-me-3 -mb-3 transition-[scale,rotate,opacity] motion-reduce:transition-none", open ? "duration-(--su-dur-pop,670ms) ease-(--su-ease-pop)" : "scale-140 -rotate-20 opacity-0 duration-100", "print:scale-100! print:rotate-0! print:opacity-100! print:transition-none!")}
                  style={{ transitionDelay: open ? "820ms" : "300ms" }}
                >
                  <Seal className="size-20 @lg:size-24">{seal}</Seal>
                </span>
              </div>
            </div>
          </article>
        </div>
        <Roll edge="top" open={open} />
        <Roll edge="bottom" open={open} />
        {/* The ribbon round the two rolls. A second way in for a pointer; the button below is the real control. */}
        <span
          aria-hidden="true"
          onClick={open ? undefined : toggle}
          className={cn("absolute inset-x-0 top-1/2 h-[76px] -translate-y-1/2 transition-[opacity,visibility] motion-reduce:transition-none print:hidden", open ? "invisible opacity-0 duration-150" : "visible cursor-pointer opacity-100 duration-200")}
          style={{ transitionDelay: open ? "0ms" : "840ms" }}
        >
          <span className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 shadow-[0_2px_5px_rgb(0_0_0/0.25)]" style={{ background: `linear-gradient(to bottom, color-mix(in oklab, ${INK} 70%, black), ${INK} 25%, color-mix(in oklab, ${INK} 88%, white) 45%, ${INK} 65%, color-mix(in oklab, ${INK} 68%, black))` }} />
          <Seal className="absolute! top-1/2 left-1/2 size-16! -translate-1/2 rounded-full shadow-[0_2px_6px_rgb(0_0_0/0.3)]">{seal}</Seal>
        </span>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2 print:hidden">
        <Button variant={open ? "ghost" : "primary"} aria-expanded={open} aria-controls={`${uid}-sheet`} onClick={toggle}>
          {open ? closeLabel : openLabel}
        </Button>
        {actions}
      </div>
    </div>
  );
}

export default CertificateUnroll;
