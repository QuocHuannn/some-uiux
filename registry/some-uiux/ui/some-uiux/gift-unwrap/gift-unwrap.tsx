"use client";
/** @registry name="gift-unwrap" type="ui" title="Gift Unwrap" description="A wrapped present that holds your content: a voucher, a code, a photo. Pull an end of the ribbon and the bow slips undone, the lid comes off and the content rises out of the tissue paper; let go too early and the bow pulls itself tight again. A plain button opens it too and wraps it again, and until it is open the content cannot be reached or read out." */
/* Adapted from sumithprabhu/antics (MIT, Copyright (c) 2026 antics contributors) packages/antics/src/components/gift-box-ribbon-pull/index.tsx at eaecc2e.
   Rewritten for some-uiux: see gift-model.ts and gift-engine.ts. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { fireConfetti } from "../confetti/confetti";
import { GiftEngine, PEEK, shadeOf, type By, type Side } from "./gift-engine";
import { BAND, BODY, BOX, KNOT, LID, LID_FACES, LID_ON, LINKS, loop, LOOP, MOUTH, REST, strip, TISSUE, TONES, VIEW, lid, type Face, type Quad } from "./gift-model";

export type GiftPattern = "plain" | "dots" | "stripes" | "check" | "sprigs";

export interface GiftUnwrapProps {
  /** What is in the box. It is inert and out of sight until the present is open. */
  children: ReactNode;
  /** What this is, for the group and for what is read out: "Noor's present". */
  label: string;
  open?: boolean;
  defaultOpen?: boolean;
  /** Called when the knot is pulled open, when the present is tapped, and when the button opens or wraps it. */
  onOpenChange?: (open: boolean, by: "drag" | "tap" | "button") => void;
  /** The button that opens it without pulling. Default "Unwrap it". */
  openLabel?: string;
  /** The same button once it is open. Default "Wrap it again"; null leaves it out. */
  closeLabel?: string | null;
  /** Beside the button once it is open: a date, a condition. */
  footer?: ReactNode;
  /** Colour of the paper: any CSS colour. Default a deep `--chart-1`. */
  paper?: string;
  /** What is printed on it. Default "dots". */
  pattern?: GiftPattern;
  /** Colour of the print. Default a mix of the ribbon and the paper. */
  patternColor?: string;
  /** Colour of the ribbon: any CSS colour. Default a pale `--chart-4`. */
  ribbon?: string;
  /** A few words on a paper tag at the bow: "For Noor". */
  tag?: string;
  /** Pieces of confetti as the lid comes off, in the colours of the present. Default 0. */
  confetti?: number;
  /** Width of the box, px. Default: with the height of the content, 215 to 338. */
  size?: number;
  className?: string;
}

const PAPER = "color-mix(in oklab, var(--chart-1) 74%, black)";
const RIBBON = "color-mix(in oklab, var(--chart-4) 34%, white)";
/** Width of the box as you see it, in the drawing's units. */
const SEEN = MOUTH[1]![0] - MOUTH[3]![0];
const LAYER = "absolute top-1/2 left-1/2 aspect-[300/246] max-w-none -translate-1/2 overflow-visible";
const FLOOR = `50% ${((VIEW.top / VIEW.height) * 100).toFixed(3)}%`;
const VIEWBOX = `${-VIEW.left} ${-VIEW.top} ${VIEW.width} ${VIEW.height}`;

const WRAPPED = lid(LID_ON);
const ENDS = [strip(REST[0]!, { cut: [false, true], gather: true, flip: -1 }), strip(REST[1]!, { cut: [false, true], gather: true })] as const;
const LOOPS = [loop(-1, 1), loop(1, 1)] as const;
/** Both ends and what joins them once the knot is open. */
const PIECES = (LINKS - 1) * 2;
const line = (p: readonly (readonly [number, number])[]) => `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;

function Print({ id, pattern }: { id: string; pattern: GiftPattern }) {
  const ink = "fill-(--su-gift-ink)";
  if (pattern === "plain") return null;
  const side = { dots: 22, stripes: 16, check: 21, sprigs: 38 }[pattern];
  return (
    <pattern id={id} width={side} height={side} patternUnits="userSpaceOnUse">
      {pattern === "dots" && (
        <>
          <circle cx="5.5" cy="5.5" r="2.1" className={ink} />
          <circle cx="16.5" cy="16.5" r="2.1" className={ink} />
        </>
      )}
      {pattern === "stripes" && <rect x="4" width="5" height="16" className={ink} />}
      {pattern === "check" && (
        <>
          <rect width="10.5" height="21" className={ink} opacity=".5" />
          <rect width="21" height="10.5" className={ink} opacity=".5" />
        </>
      )}
      {pattern === "sprigs" &&
        (["translate(10 9) rotate(24)", "translate(29 28) rotate(-32)"] as const).map((at) => (
          <g key={at} transform={at}>
            <path d="M0 9C-.6 4 -.4 0 .4 -7" fill="none" className="stroke-(--su-gift-ink)" strokeWidth="1.1" strokeLinecap="round" />
            <path d="M0 4C-4.600 3.800 -6 1.400 -6.200 -1C-3.200 -.8 -.8 .8 0 4ZM.1 1.500C4.600 1 5.800 -1.400 5.900 -3.800C2.900 -3.400 .8 -1.700 .1 1.500ZM.2 -2.600C-3 -3.600 -4 -5.600 -3.800 -7.600C-1.500 -6.800 0 -5.400 .2 -2.600Z" className={ink} />
            <circle cx=".6" cy="-9" r="1.700" className={ink} />
          </g>
        ))}
    </pattern>
  );
}

/** One side of the box or the lid, in its own flat units: paper, print, light, then what is on it. */
function Paper({ f, w, h, print, part, children }: { f: Face; w: number; h: number; print: string | null; part?: string; children?: ReactNode }) {
  return (
    <g data-su-part={part} transform={f.matrix} style={f.seen > 0 ? undefined : { display: "none" }}>
      <rect width={w} height={h} className="fill-(--su-gift-paper) stroke-(--su-gift-paper)" strokeWidth=".6" />
      {print && <rect width={w} height={h} fill={`url(#${print})`} />}
      <rect data-shade="" width={w} height={h} fill={f.light > 0.6 ? "white" : "black"} opacity={shadeOf(f.light)} />
      {children}
    </g>
  );
}

/** Ribbon lying on the paper. It runs off to its far end when the knot opens. */
function Band({ part, length, at, shade = 0 }: { part: string; length: number; at: string; shade?: number }) {
  return (
    <g transform={at}>
      <g data-su-part={part} style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}>
        <rect x={-BAND / 2} width={BAND} height={length} className="fill-(--su-gift-ribbon)" />
        <rect x={-BAND / 2 + 3.5} width="3" height={length} fill="white" opacity=".22" />
        <rect x={BAND / 2 - 4.5} width="4.500" height={length} fill="black" opacity=".08" />
        {shade > 0 && <rect x={-BAND / 2} width={BAND} height={length} fill="black" opacity={shade} />}
      </g>
    </g>
  );
}

function Lid({ slot, print, bands }: { slot: "lid-top" | "lid-back"; print: string | null; bands?: boolean }) {
  const { w, h, d } = LID;
  return (
    <g data-su-part={slot} style={slot === "lid-back" ? { display: "none" } : undefined}>
      {LID_FACES.map((name) => {
        const wide = name === "top" || name === "front" || name === "back" ? w : d;
        const tall = name === "top" ? d : h;
        return (
          <Paper key={name} part={`${slot}-${name}`} f={WRAPPED[name]} w={wide} h={tall} print={print}>
            {name === "top" && (
              <>
                {/* Light along the two near edges, where the paper is folded over. */}
                <path d={`M0 ${d - 0.6}H${w}M${w - 0.6} 0V${d}`} stroke="white" strokeOpacity=".38" strokeWidth="1.2" />
                {bands && (
                  <>
                    <Band part="band-top" length={d / 2} at={`translate(${w / 2} ${d / 2})`} />
                    <Band part="band-top" length={d / 2} at={`translate(${w / 2} ${d / 2}) rotate(180)`} />
                    <Band part="band-top" length={w / 2} at={`translate(${w / 2} ${d / 2}) rotate(90)`} />
                    <Band part="band-top" length={w / 2} at={`translate(${w / 2} ${d / 2}) rotate(-90)`} />
                  </>
                )}
              </>
            )}
            {bands && name === "front" && <Band part="band-rim" length={h} at={`translate(${w / 2} 0)`} shade={0.05} />}
            {bands && name === "side" && <Band part="band-rim" length={h} at={`translate(${d / 2} 0)`} shade={0.3} />}
            {name !== "top" && <path d={`M0 ${h - 0.5}H${wide}`} stroke="black" strokeOpacity=".16" strokeWidth="1" />}
          </Paper>
        );
      })}
    </g>
  );
}

const Pieces = ({ part, quads, count, hidden }: { part: string; quads: readonly Quad[]; count: number; hidden?: boolean }) =>
  Array.from({ length: count }, (_, i) => {
    const q = hidden ? undefined : quads[i];
    const tone = q && TONES[q.level];
    return <path key={i} data-su-part={part} d={q?.d ?? ""} strokeWidth=".6" strokeLinejoin="round" style={{ fill: tone, stroke: tone }} />;
  });

const Tissue = ({ folds }: { folds: (typeof TISSUE)["back" | "front"] }) => (
  <g data-su-part="tissue" style={{ transformBox: "fill-box", transformOrigin: "50% 100%", visibility: "hidden" }}>
    {folds.map((f, i) => (
      <g key={i}>
        <path d={f.d} className="fill-(--su-gift-tissue) stroke-(--su-gift-tissue)" strokeWidth=".5" />
        <path d={f.d} opacity={f.shade} />
      </g>
    ))}
  </g>
);

/** A paper tag on a thread from the knot. */
function Tag({ children }: { children: string }) {
  const whole = useRef<SVGTextElement>(null);
  const [fit, setFit] = useState({ of: "", text: "", wide: 0, tight: false });
  useLayoutEffect(() => {
    const measure = () => {
      const el = whole.current;
      const w = el?.getComputedTextLength();
      if (!el || !w) return;
      let n = children.length;
      // Squeezed a little where it is long, cut where that would be hard to read.
      if (w > 134) while (n > 1 && el.getSubStringLength(0, n) > 126) n--;
      setFit({ of: children, text: n < children.length ? `${children.slice(0, n).replace(/[\s\uD800-\uDBFF]+$/, "")}…` : children, wide: Math.min(96, w), tight: w > 96 });
    };
    measure();
    void document.fonts?.ready.then(measure);
  }, [children]);
  const { text, wide, tight } = fit.of === children ? fit : { text: children, wide: Math.min(96, children.length * 5.9), tight: children.length > 16 };
  const w = wide + 27;
  const type = { y: 4, fontSize: 11.5, fontWeight: 600, letterSpacing: "-.01em" };
  const edge = `M-5 -10H${3 - w}Q${-w} -10 ${-w} -7V7Q${-w} 10 ${3 - w} 10H-5L2 3V-3Z`;
  return (
    <g data-su-part="tag">
      <path d={`M${KNOT[0] - 4} ${KNOT[1] + 2}C-34 -84 -40 -62 -46 -30`} fill="none" strokeWidth="1.2" style={{ stroke: TONES[12] }} />
      <g transform="translate(-41 -28) rotate(-7)">
        <path d={edge} transform="translate(2.500 3.500)" opacity=".2" />
        <path d={edge} className="fill-(--su-gift-tissue)" />
        <circle cx="-6" r="2.200" fill="black" opacity=".34" />
        <text ref={whole} {...type} visibility="hidden">
          {children}
        </text>
        {/* Set from its middle, which is the same place from right to left. */}
        <text {...type} x={9 - w + wide / 2} textAnchor="middle" textLength={tight ? 96 : undefined} lengthAdjust={tight ? "spacingAndGlyphs" : undefined} className="fill-[#26221f] select-none">
          {text}
        </text>
      </g>
    </g>
  );
}

const colour = (host: HTMLElement, value: string) => {
  const probe = host.appendChild(document.createElement("span"));
  probe.style.color = value;
  const c = getComputedStyle(probe).color;
  probe.remove();
  return c;
};

export function GiftUnwrap({ children, label, open: openProp, defaultOpen = false, onOpenChange, openLabel = "Unwrap it", closeLabel = "Wrap it again", footer, paper = PAPER, pattern = "dots", patternColor, ribbon = RIBBON, tag, confetti = 0, size, className }: GiftUnwrapProps) {
  const id = useId();
  const svg = id.replace(/\W/g, "");
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const [first] = useState(open);
  const [asked, setAsked] = useState(0);

  const stage = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const engine = useRef<GiftEngine>(null);
  /** The button was pressed or has the focus, and may leave the page. */
  const pressed = useRef(false);
  const grip = useRef<((how: "drop" | "cancel") => void) | null>(null);

  const request = (next: boolean, by: By) => {
    pressed.current = by === "button" || (!!toggle.current && document.activeElement === toggle.current);
    if (openProp === undefined) setOwn(next);
    onOpenChange?.(next, by);
    setAsked((n) => n + 1);
  };
  const party = () => {
    const el = stage.current;
    if (!el || confetti <= 0) return;
    const colors = ["var(--su-gift-ribbon)", "var(--su-gift-paper)", "var(--su-gift-ink)"].map((c) => colour(el, c));
    void fireConfetti({ from: el.querySelector('[data-su-part="lid-top"]'), count: confetti, colors, spread: 74, velocity: 24, scalar: 0.8, ticks: 130 });
  };
  const now = useRef({ open, request, party });
  useLayoutEffect(() => {
    now.current = { open, request, party };
  });

  useLayoutEffect(() => {
    const s = stage.current!;
    const e = new GiftEngine(s, content.current!, { pulled: () => now.current.request(true, "drag"), opened: () => now.current.party() }, now.current.open);
    engine.current = e;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    e.still = still.matches;
    e.layout();
    s.removeAttribute("data-su-early");
    const refit = () => {
      grip.current?.("cancel");
      e.layout();
    };
    const calm = () => {
      grip.current?.("cancel");
      e.still = still.matches;
      e.finish();
      e.draw();
    };
    const ro = new ResizeObserver(refit);
    ro.observe(s);
    ro.observe(content.current!);
    const io = new IntersectionObserver(([x]) => {
      if (!x?.isIntersecting) grip.current?.("cancel");
      e.see(!!x?.isIntersecting);
    });
    io.observe(s);
    still.addEventListener("change", calm);
    return () => {
      grip.current?.("cancel");
      ro.disconnect();
      io.disconnect();
      still.removeEventListener("change", calm);
      e.dispose();
      engine.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    // Opened by the hand that still holds the ribbon: it keeps it. Anything else lets go.
    if (!open || !engine.current?.through) grip.current?.("cancel");
    engine.current?.setOpen(open);
    const active = document.activeElement;
    const lost = pressed.current && !toggle.current && (!active || active === document.body);
    pressed.current = false;
    if (open && lost) content.current?.focus({ preventScroll: true });
    else if (!open && content.current?.contains(active)) toggle.current?.focus({ preventScroll: true });
  }, [open]);
  // Pulled open and kept shut by the page: the bow ties itself again.
  useEffect(() => {
    if (!asked || now.current.open) return;
    grip.current?.("cancel");
    engine.current?.back();
  }, [asked]);

  const onGrab = (e: ReactPointerEvent<SVGPathElement>, side: Side) => {
    const g = engine.current;
    if (!g?.tied || grip.current || e.button !== 0) return;
    e.preventDefault();
    const el = e.currentTarget;
    const at = g.local(e);
    const from = g.end(side);
    const pointer = e.pointerId;
    let moved = false;
    el.setPointerCapture(pointer);
    el.style.cursor = "grabbing";
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointer) return;
      const p = g.local(ev);
      if (!moved) {
        if (Math.hypot(p.x - at.x, p.y - at.y) < 4) return;
        moved = true;
        if (g.tied) g.grab(side);
      }
      g.drag(from[0] + p.x - at.x, from[1] + p.y - at.y);
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== pointer) return;
      if (ev.type === "pointerup") move(ev);
      end(ev.type === "pointerup" ? "drop" : "cancel");
    };
    const stop = () => end("cancel");
    const key = (ev: globalThis.KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      ev.stopPropagation();
      stop();
    };
    const end = (how: "drop" | "cancel") => {
      grip.current = null;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      el.removeEventListener("lostpointercapture", up);
      window.removeEventListener("blur", stop);
      window.removeEventListener("keydown", key, true);
      if (el.hasPointerCapture(pointer)) el.releasePointerCapture(pointer);
      el.style.cursor = "";
      if (how === "drop" && !moved) now.current.request(true, "tap");
      else if (moved) g.release(how === "drop");
    };
    grip.current = end;
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    el.addEventListener("lostpointercapture", up);
    window.addEventListener("blur", stop);
    window.addEventListener("keydown", key, true);
  };

  const print = pattern === "plain" ? null : `${svg}p`;
  const tap = () => {
    if (engine.current?.tied) request(true, "tap");
  };
  const height = size ? `${Math.round((size / SEEN) * VIEW.height)}px` : "clamp(244px, 94%, 384px)";

  return (
    <div
      role="group"
      aria-label={label}
      data-slot="gift-unwrap"
      data-state={open ? "open" : "wrapped"}
      className={cn("w-full min-w-0", className)}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") engine.current?.nudge();
      }}
    >
      <div
        ref={stage}
        // Open from the start: the box is drawn in its place once it has been measured.
        data-su-early={first ? "" : undefined}
        className="@container relative isolate flex flex-col items-center justify-end pt-2 data-su-early:[&>svg]:invisible"
        style={
          {
            "--su-gift-paper": paper,
            "--su-gift-ribbon": ribbon,
            "--su-gift-ink": patternColor ?? "color-mix(in oklab, var(--su-gift-ribbon) 54%, var(--su-gift-paper))",
            "--su-gift-tissue": "color-mix(in oklab, var(--su-gift-ribbon) 7%, white)",
            // A little under the full width: it grows by a few per cent as it is opened.
            "--su-gift-h": `min(${height}, 78cqw)`,
            minHeight: size ? Math.max(292, Math.round((size / SEEN) * VIEW.height) + 24) : 292,
            paddingBottom: PEEK,
          } as CSSProperties
        }
      >
        <svg data-su-part="under" aria-hidden="true" viewBox={VIEWBOX} className={cn(LAYER, "pointer-events-none z-0 h-(--su-gift-h)")} style={{ transformOrigin: FLOOR }}>
          <defs>
            <radialGradient id={`${svg}s`}>
              <stop offset="0" stopOpacity=".44" />
              <stop offset=".55" stopOpacity=".36" />
              <stop offset=".72" stopOpacity=".17" />
              <stop offset=".86" stopOpacity=".05" />
              <stop offset="1" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${svg}i`} x2="0" y2="1">
              <stop offset="0" stopOpacity=".16" />
              <stop offset="1" stopOpacity=".6" />
            </linearGradient>
            <Print id={`${svg}p`} pattern={pattern} />
          </defs>
          <ellipse data-su-part="lean-shadow" cx="78" cy="-34" rx="104" ry="30" fill={`url(#${svg}s)`} style={{ opacity: 0 }} />
          <ellipse cx="6" cy="6" rx="146" ry="53" fill={`url(#${svg}s)`} />
          <Lid slot="lid-back" print={print} />
          {/* Inside the box. */}
          {(["back", "left"] as const).map((name) => (
            <g key={name} transform={BODY[name].matrix}>
              <rect width={name === "back" ? BOX.w : BOX.d} height={BOX.h} style={{ fill: "color-mix(in oklab, var(--su-gift-paper) 46%, white)" }} />
              <rect width={name === "back" ? BOX.w : BOX.d} height={BOX.h} fill={`url(#${svg}i)`} />
              {name === "left" && <rect width={BOX.d} height={BOX.h} opacity=".14" />}
            </g>
          ))}
          <g transform={BODY.floor.matrix}>
            <rect width={BOX.w} height={BOX.d} style={{ fill: "color-mix(in oklab, var(--su-gift-paper) 46%, black)" }} />
          </g>
          <Tissue folds={TISSUE.back} />
        </svg>

        <div
          ref={content}
          id={`${id}-content`}
          role="group"
          aria-label={`${label}, unwrapped`}
          tabIndex={open ? -1 : undefined}
          inert={!open}
          className={cn("relative w-fit max-w-full min-w-0 rounded-[min(16px,calc(var(--radius,1rem)*99))]", focusRing)}
          style={{ visibility: first ? undefined : "hidden" }}
        >
          {children}
        </div>

        <svg data-su-part="over" aria-hidden="true" viewBox={VIEWBOX} className={cn(LAYER, "pointer-events-none z-2 h-(--su-gift-h)")} style={{ transformOrigin: FLOOR }}>
          <defs>
            <linearGradient id={`${svg}l`} x2="0" y2="1">
              <stop offset="0" stopOpacity=".34" />
              <stop offset="1" stopOpacity="0" />
            </linearGradient>
          </defs>
          <Tissue folds={TISSUE.front} />
          <g onClick={tap} className={open ? undefined : "pointer-events-auto cursor-pointer"}>
            <Paper f={BODY.front} w={BOX.w} h={BOX.h} print={print}>
              <Band part="band-wall" length={BOX.h} at={`translate(${BOX.w / 2} 0)`} shade={0.05} />
              <path d={`M${BOX.w - 0.5} 0V${BOX.h}`} stroke="white" strokeOpacity=".2" strokeWidth="1" />
              <rect y={BOX.h - 10} width={BOX.w} height="10" fill="black" opacity=".05" />
            </Paper>
            <Paper f={BODY.side} w={BOX.d} h={BOX.h} print={print}>
              {/* The paper folded in at the end of the box. */}
              <path d={`M0 ${BOX.h}L${BOX.d / 2} ${BOX.h - 58}L${BOX.d} ${BOX.h}Z`} fill="white" opacity=".05" />
              <path d={`M0 ${BOX.h}L${BOX.d / 2} ${BOX.h - 58}L${BOX.d} ${BOX.h}`} fill="none" stroke="black" strokeOpacity=".2" strokeWidth="1" />
              <path d={`M1.500 ${BOX.h}L${BOX.d / 2} ${BOX.h - 56.500}L${BOX.d - 1.500} ${BOX.h}`} fill="none" stroke="white" strokeOpacity=".16" strokeWidth="1" />
              <Band part="band-wall" length={BOX.h} at={`translate(${BOX.d / 2} 0)`} shade={0.3} />
            </Paper>
            <g data-su-part="lid-shadow">
              <g transform={BODY.front.matrix}>
                <rect y="26" width={BOX.w} height="17" fill={`url(#${svg}l)`} />
              </g>
              <g transform={BODY.side.matrix}>
                <rect y="26" width={BOX.d} height="17" fill={`url(#${svg}l)`} />
              </g>
            </g>
            <Lid slot="lid-top" print={print} bands />
          </g>
        </svg>

        {/* touch-action has no effect on the paths themselves, so it is set here. */}
        <svg data-su-part="top" aria-hidden="true" viewBox={VIEWBOX} className={cn(LAYER, "pointer-events-none z-4 h-(--su-gift-h) touch-none")}>
          <defs>
            <radialGradient id={`${svg}b`}>
              <stop offset="0" stopOpacity=".5" />
              <stop offset=".55" stopOpacity=".26" />
              <stop offset="1" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse data-su-part="bow-shadow" cx={KNOT[0] + 4} cy={KNOT[1] + 2} rx="84" ry="20" fill={`url(#${svg}b)`} style={{ opacity: first ? 0 : 0.9 }} />
          {tag && <Tag>{tag}</Tag>}
          <g data-su-part="ends">
            <path data-su-part="ribbon-shadow" d={first ? "" : ENDS.map((e) => e.outline).join("")} transform="translate(3.500 5)" opacity=".2" />
            <Pieces part="ribbon" quads={[...ENDS[0].quads, ...ENDS[1].quads]} count={PIECES} hidden={first} />
          </g>
          <g data-su-part="bow" transform={`translate(${KNOT[0]} ${KNOT[1].toFixed(1)})`} style={first ? { display: "none" } : undefined}>
            <Pieces part="loop-l" quads={LOOPS[0]} count={LOOP} />
            <Pieces part="loop-r" quads={LOOPS[1]} count={LOOP} />
            <g data-su-part="knot">
              <path d="M-10.500 -7C-9 -12.500 9 -12.500 10.500 -7C12 -2 12 4 10.500 8.500C8 12.500 -8 12.500 -10.500 8.500C-12 4 -12 -2 -10.500 -7Z" style={{ fill: TONES[21] }} />
              <path d="M-10.500 8.500C-8 12.500 8 12.500 10.500 8.500C11.400 6 11.800 3 11.800 0C7 7.500 -7 7.500 -11.800 0C-11.800 3 -11.400 6 -10.500 8.500Z" fill="black" opacity=".18" />
              <path d="M-7 -8C-3 -10.400 3 -10.400 7 -8C3.500 -6 -3.500 -6 -7 -8Z" fill="white" opacity=".42" />
              <path d="M-4.500 -5.500C-5.600 -1 -5.400 4 -4 8M4 -5.500C5.200 -1 5 4 3.600 8" fill="none" stroke="black" strokeOpacity=".16" strokeWidth="1.1" strokeLinecap="round" />
            </g>
          </g>
          {([0, 1] as const).map((side) => (
            <path key={side} data-su-part={`grip-${side}`} d={line(REST[side]!.filter((_, i) => i > 3))} onPointerDown={(e) => onGrab(e, side)} fill="none" stroke="transparent" strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" className={open ? "pointer-events-none" : "cursor-grab [pointer-events:stroke]"} />
          ))}
        </svg>
      </div>

      <div className="mt-3 flex min-h-8 flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-[12.5px] text-muted-foreground pointer-coarse:min-h-10">
        {open && footer}
        {(!open || closeLabel !== null) && (
          <Button ref={toggle} variant="ghost" aria-expanded={open} aria-controls={`${id}-content`} onClick={() => request(!open, "button")}>
            {open ? closeLabel : openLabel}
          </Button>
        )}
      </div>
      {tag && <p className="sr-only">{tag}</p>}
      <span role="status" className="sr-only">
        {asked ? `${label}: ${open ? "unwrapped" : "wrapped"}.` : ""}
      </span>
    </div>
  );
}

export default GiftUnwrap;
