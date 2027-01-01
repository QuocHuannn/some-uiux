"use client";
/** @registry part-of="template-portfolio" */

/**
 * Project: one piece up close. Whole shows it on the mat; Pencil puts the line drawing over the print with a divider to
 * drag; Actual size shows it at its true centimetres, to pan around when it is bigger than the window. Below it, the
 * story, how it was made and three details cut from the same drawing. Smaller and Larger step through the pieces.
 */
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import { flushSync } from "react-dom";
import { cn, focusRing, onPaper } from "@/lib/some-uiux/utils";
import { buttonClass } from "@/components/ui/some-uiux/button";
import { CompareSlider } from "@/components/ui/some-uiux/compare-slider/compare-slider";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import type { PortfolioWords, Work } from "./portfolio-data";
import { sizeLabel } from "./mat";

/** A CSS centimetre. Close to a real one on most screens, never promised. */
const CM = 96 / 2.54;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const Arrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4 flex-none rtl:-scale-x-100">
    <path d={back ? "M13 8H3.5M7 4 3 8l4 4" : "M3 8h9.5M9 4l4 4-4 4"} />
  </svg>
);

function ActualSize({ work, words: w }: { work: Work; words: PortfolioWords }) {
  const Art = work.art;
  const box = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState({ w: 640, h: 520 });
  const [uw, uh] = work.units;
  /** Units of the drawing per CSS pixel at true size. */
  const k = uw / work.width / CM;
  const view = { w: frame.w * k, h: frame.h * k };
  const [at, setAt] = useState({ x: uw / 2, y: uh * 0.42 });
  // A piece smaller than the window sits still in the middle; a larger one pans to its edges.
  const inside = (c: number, seen: number, whole: number) => (seen >= whole ? whole / 2 : clamp(c, seen / 2, whole - seen / 2));
  const x = inside(at.x, view.w, uw);
  const y = inside(at.y, view.h, uh);
  const pans = view.w < uw || view.h < uh;
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setFrame({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    const offPaper = onPaper(() => flushSync(read));
    return () => {
      ro.disconnect();
      offPaper();
    };
  }, []);

  const onKeyDown = (e: KeyboardEvent) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    setAt({ x: x + d[0]! * view.w * 0.2, y: y + d[1]! * view.h * 0.2 });
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (d) setAt({ x: d.x - (e.clientX - d.px) * k, y: d.y - (e.clientY - d.py) * k });
  };

  return (
    <div
      ref={box}
      data-pan=""
      role="group"
      tabIndex={pans ? 0 : undefined}
      aria-label={w.actualLabel(work.title, pans)}
      onKeyDown={pans ? onKeyDown : undefined}
      onPointerDown={(e) => {
        if (!pans || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { px: e.clientX, py: e.clientY, x, y };
      }}
      onPointerMove={onPointerMove}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      className={cn("absolute inset-0 overflow-hidden focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white", pans && "cursor-grab active:cursor-grabbing", pans && (view.h < uh ? "touch-none" : "touch-pan-y"))}
    >
      <Art view={`${x - view.w / 2} ${y - view.h / 2} ${view.w} ${view.h}`} className="size-full" />
    </div>
  );
}

export interface ProjectProps {
  works: readonly Work[];
  work: Work;
  words: PortfolioWords;
  headingRef: Ref<HTMLHeadingElement>;
  /** Href of a piece, and of the index. */
  hrefOf: (work: Work | null) => string;
  /** Fills the size in the contact form. */
  onAsk: (work: Work) => void;
  open: boolean;
  heading: string;
}

export function Project({ works, work, words: w, headingRef, hrefOf, onAsk, open, heading }: ProjectProps) {
  const [look, setLook] = useState("whole");
  const i = works.indexOf(work);
  const smaller = works[i - 1];
  const larger = works[i + 1];
  const Art = work.art;
  const [uw, uh] = work.units;
  const wrap = "mx-auto max-w-[88rem] px-5 @min-[40rem]/pf:px-10";
  const step = cn("inline-flex min-h-10 items-center gap-2 rounded-sm font-medium underline-offset-4 hover:underline", focusRing);

  return (
    <article aria-labelledby="project-title">
      <nav aria-label={w.navPieces} className={cn(wrap, "flex flex-wrap items-center justify-between gap-x-6 py-2 text-[15px]")}>
        <a href={hrefOf(null)} className={step}>
          <Arrow back /> {w.allPieces}
        </a>
        <span className="flex items-center gap-5">
          <span className="hidden text-muted-foreground tabular-nums @min-[40rem]/pf:inline">
            {w.position(i + 1, works.length)}
          </span>
          {smaller ? (
            <a href={hrefOf(smaller)} aria-label={`${w.smaller}: ${smaller.title}`} className={step}>
              {w.smaller}
            </a>
          ) : (
            <span className="text-muted-foreground">{w.smallest}</span>
          )}
          {larger ? (
            <a href={hrefOf(larger)} aria-label={`${w.larger}: ${larger.title}`} className={step}>
              {w.larger}
            </a>
          ) : (
            <span className="text-muted-foreground">{w.largest}</span>
          )}
        </span>
      </nav>

      <div className="relative h-[min(72vh,680px)] min-h-[420px] bg-(--mat) [background-image:linear-gradient(to_right,var(--mat-faint)_1px,transparent_1px),linear-gradient(to_bottom,var(--mat-faint)_1px,transparent_1px)] [background-position:center] [background-size:37.8px_37.8px]">
        {look === "actual" ? (
          <ActualSize key={work.id} work={work} words={w} />
        ) : (
          <div className="[container-type:size] absolute inset-x-5 top-6 bottom-20 grid place-items-center">
            {/* The largest box of the piece's own proportions that fits the mat. */}
            <div style={{ aspectRatio: `${uw} / ${uh}`, width: `min(100cqw, ${(100 * uw) / uh}cqh)` }}>
              {look === "pencil" ? (
                <CompareSlider
                  key={work.id}
                  className="aspect-auto size-full rounded-none"
                  aria-label={w.divider}
                  beforeLabel={w.pencil}
                  afterLabel={w.finished}
                  before={
                    <div className="size-full bg-[#fbfaf4]">
                      <Art pencil className="size-full" />
                    </div>
                  }
                  after={<Art className="size-full" />}
                />
              ) : (
                <Art className="size-full" />
              )}
            </div>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-4 flex justify-center px-5">
          <SegmentedControl
            aria-label={w.lookLabel}
            value={look}
            onValueChange={setLook}
            options={[
              { value: "whole", label: w.whole },
              { value: "pencil", label: w.pencil },
              { value: "actual", label: w.actual },
            ]}
            className="shadow-md"
          />
        </div>
      </div>

      <div className={cn(wrap, "grid gap-x-16 gap-y-10 pt-12 pb-16 @min-[60rem]/pf:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]")}>
        <div>
          <h1 id="project-title" ref={headingRef} tabIndex={-1} className={cn(heading, "text-[40px] leading-[1.02] text-balance break-words outline-none @min-[40rem]/pf:text-[64px]")}>
            {work.title}
          </h1>
          <p className="mt-3 text-[18px]">
            {w.caption(work.kind, work.client, work.year)}
          </p>
          <div className="mt-7 grid max-w-[58ch] gap-4 text-[17px] leading-relaxed text-pretty">
            {work.story.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
          </div>
        </div>
        <div className="content-start">
          <dl className="border-t-2 border-foreground text-[15px] leading-6">
            <div className="grid grid-cols-[6rem_minmax(0,1fr)] border-b border-border py-3">
              <dt className="text-muted-foreground">{w.trueSize}</dt>
              <dd className="tabular-nums">
                {w.sizes(sizeLabel(work.width), sizeLabel(work.height))}
              </dd>
            </div>
            <div className="grid grid-cols-[6rem_minmax(0,1fr)] border-b border-border py-3">
              <dt className="text-muted-foreground">{w.made}</dt>
              <dd>{work.made}</dd>
            </div>
            {work.inks && (
              <div className="grid grid-cols-[6rem_minmax(0,1fr)] border-b border-border py-3">
                <dt className="text-muted-foreground">{w.inks}</dt>
                <dd>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {work.inks.map((ink) => (
                      <li key={ink.name} className="flex items-center gap-1.5">
                        <span aria-hidden="true" className="size-3.5 border border-foreground/20" style={{ background: ink.color }} />
                        {ink.name}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            )}
          </dl>
          <a href="#contact" onClick={() => onAsk(work)} className={buttonClass("primary", "lg", false, "mt-6")}>
            {open ? w.askSize : w.joinSize}
          </a>
        </div>
      </div>

      <div className={cn(wrap, "grid gap-x-6 gap-y-8 pb-16 @min-[40rem]/pf:grid-cols-3")}>
        {work.details.map((d) => (
          <figure key={d.view}>
            <Art view={d.view} preserveAspectRatio="xMidYMid slice" className="aspect-[4/3] w-full" />
            <figcaption className="mt-3 max-w-[40ch] text-[15px] leading-6 text-pretty">{d.caption}</figcaption>
          </figure>
        ))}
      </div>

      <nav aria-label={w.navNext} className="border-y-2 border-foreground">
        <div className={cn(wrap, "grid grid-cols-2 px-0! text-[15px]")}>
          {[smaller, larger].map((piece, n) => {
            const Next = piece?.art;
            return piece && Next ? (
              <a
                key={piece.id}
                href={hrefOf(piece)}
                className={cn("group flex items-end justify-between gap-4 px-5 py-6 outline-offset-[-4px] hover:bg-muted @min-[40rem]/pf:px-10", n === 1 && "flex-row-reverse border-s-2 border-foreground text-end", "focus-visible:outline-2 focus-visible:outline-ring")}
              >
                <span className="min-w-0">
                  <span className="text-muted-foreground">
                    {n ? w.larger : w.smaller}, {sizeLabel(piece.height)}
                  </span>
                  <span className={cn(heading, "mt-1 block text-[20px] leading-tight text-balance break-words @min-[40rem]/pf:text-[28px]")}>{piece.title}</span>
                </span>
                <Next className="hidden h-20 w-auto flex-none @min-[40rem]/pf:block" />
              </a>
            ) : (
              <p key={n} className={cn("px-5 py-6 text-muted-foreground @min-[40rem]/pf:px-10", n === 1 && "border-s-2 border-foreground text-end")}>
                {n ? w.nothingLarger : w.nothingSmaller}
              </p>
            );
          })}
        </div>
      </nav>
    </article>
  );
}
