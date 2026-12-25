"use client";
/** @registry part-of="template-fitness-studio" */
/**
 * The paper: a photocopied sheet with a row of tabs along its foot. A tab is a place, a gap is a place somebody has.
 * Pull a tab and it stretches, rips and comes away in your hand; let go early and it springs back. Everything a pull
 * does, the button on the sheet does too, so the tabs themselves stay out of the accessibility tree.
 */
import { useId, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { prefersReducedMotion, rubberBand } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";
import type { Paper, Pass, PassKind, Picture } from "./fitness-studio-data";
import { chance } from "./fitness-studio-utils";

/** The sheet's colour, for a block and everything in it. Ink on paper stays black at night too. */
export const paperStyle = (paper: Paper) => ({ "--paper": `var(--paper-${paper})` }) as CSSProperties;

/** A torn edge along the top of a scrap, as a clip path: the same id always tears the same way. */
function ragged(id: string, depth: number): string {
  const n = 7;
  const teeth = Array.from({ length: n + 1 }, (_, i) => `${((i / n) * 100).toFixed(1)}% ${(chance(`${id}r${i}`) * depth).toFixed(1)}px`);
  return `polygon(${teeth.join(",")},100% 100%,0 100%)`;
}
/** The bit of a tab that stays on the sheet. */
function stub(id: string): string {
  const n = 5;
  const teeth = Array.from({ length: n + 1 }, (_, i) => `${100 - (i / n) * 100}% ${(3 + chance(`${id}s${i}`) * 7).toFixed(1)}px`);
  return `polygon(0 0,100% 0,${teeth.join(",")})`;
}

/* ── Pictures: one black shape each, shaded with copier dots ── */

const SHAPES: Record<Picture, { shape: ReactNode; light: ReactNode }> = {
  kettlebell: {
    shape: <path fillRule="evenodd" d="M62 92C52 60 50 20 78 14H122C150 20 148 60 138 92C166 108 172 142 158 168C152 180 146 186 138 186H62C54 186 48 180 42 168C28 142 34 108 62 92ZM84 86H116C124 62 126 40 114 36H86C74 40 76 62 84 86Z" />,
    light: <ellipse cx="82" cy="124" rx="34" ry="28" />,
  },
  glove: {
    shape: <path d="M70 128C50 112 44 84 48 58C52 24 84 8 122 12C164 16 188 46 184 84C181 110 168 124 154 134L150 146H76ZM74 154H152L156 190H70ZM40 60C22 60 10 74 14 94C18 114 40 132 64 138L62 122C48 108 40 88 40 60Z" />,
    light: <ellipse cx="126" cy="52" rx="34" ry="24" />,
  },
  ring: {
    shape: <path fillRule="evenodd" d="M100 12C150 12 188 50 188 98C188 146 150 184 100 184C50 184 12 146 12 98C12 50 50 12 100 12ZM100 30C62 30 32 60 32 98C32 136 62 166 100 166C138 166 168 136 168 98C168 60 138 30 100 30ZM100 74A40 40 0 1 1 99.9 74ZM2 74H13V122H2ZM187 74H198V122H187Z" />,
    light: <ellipse cx="86" cy="100" rx="22" ry="18" />,
  },
  mat: {
    shape: <path fillRule="evenodd" d="M44 60H176C188 60 196 78 196 102C196 126 188 144 176 144H44C20 144 4 126 4 102C4 78 20 60 44 60ZM44 70C28 70 14 84 14 102C14 120 28 134 44 134C60 134 72 120 72 102C72 88 62 78 48 78C36 78 26 88 26 102C26 114 34 122 45 122C54 122 60 114 60 104C60 96 54 90 47 90C41 90 38 95 38 101H46C46 98 52 98 52 104C52 110 49 114 45 114C38 114 34 109 34 102C34 92 40 86 48 86C58 86 64 92 64 102C64 116 56 126 44 126C32 126 22 116 22 102C22 88 32 78 44 78Z" />,
    light: <path d="M84 66H172V92H84Z" />,
  },
  rope: {
    shape: (
      <>
        <path d="M40 10H58L64 74H46ZM142 10H160L154 74H136Z" />
        <path d="M55 72C52 128 40 184 92 186C150 188 158 128 145 72" fill="none" stroke="currentColor" strokeWidth="9" />
      </>
    ),
    light: <path d="M42 12H52L56 70H49ZM144 12H152L146 70H140Z" />,
  },
};

export function Drawing({ picture, className }: { picture: Picture; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { shape, light } = SHAPES[picture];
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className={cn("text-(--ink)", className)}>
      <defs>
        <pattern id={`${id}p`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
          <circle cx="3.5" cy="3.5" r="2.3" fill="var(--paper)" />
        </pattern>
        <pattern id={`${id}q`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
          <circle cx="3.5" cy="3.5" r="1.2" fill="var(--paper)" />
        </pattern>
        <clipPath id={`${id}c`}>{picture === "rope" ? <path d="M40 10H58L64 74H46ZM142 10H160L154 74H136Z" /> : shape}</clipPath>
      </defs>
      <g fill="currentColor">{shape}</g>
      <g clipPath={`url(#${id}c)`}>
        <g fill={`url(#${id}q)`} transform="translate(-8 -8) scale(1.16)">
          {light}
        </g>
        <g fill={`url(#${id}p)`}>{light}</g>
      </g>
    </svg>
  );
}

/* ── The row of tabs ── */

export interface TabsProps {
  /** Seeds the ragged edges. */
  id: string;
  places: number;
  torn: ReadonlySet<number>;
  /** Written down each tab. */
  text: string;
  /** A second line, where a tab is wide enough for it. */
  note?: string;
  /** Left out, the tabs are a picture. */
  onTear?: (index: number) => void;
  className?: string;
}

/** Past this pull, in px, a tab comes off. */
const RIP = 44;

export function Tabs({ id, places, torn, text, note, onTear, className }: TabsProps) {
  return (
    <div aria-hidden="true" className={cn("relative -mt-px flex h-(--tab-h) items-start", className)}>
      {Array.from({ length: places }, (_, i) =>
        torn.has(i) ? <span key={i} className="h-2.5 min-w-0 flex-1 bg-(--paper)" style={{ clipPath: stub(`${id}${i}`) }} /> : <Tab key={i} index={i} last={i === places - 1 || torn.has(i + 1)} text={text} note={note} onTear={onTear} />,
      )}
    </div>
  );
}

function Tab({ index, last, text, note, onTear }: { index: number; last: boolean; text: string; note?: string; onTear?: (index: number) => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  const pull = useRef<{ x: number; y: number; off: boolean; far: number } | null>(null);
  const [held, setHeld] = useState(false);

  const place = (x: number, y: number, turn: number, stretch = 1) => {
    if (ref.current) ref.current.style.transform = `translate(${x}px,${y}px) rotate(${turn}deg) scaleY(${stretch})`;
  };
  /** The scrap drops out of the hand, then the place is asked for. */
  const away = (x: number, y: number) => {
    const el = ref.current;
    const done = () => {
      onTear?.(index);
      if (el) el.style.transform = "";
    };
    if (!el || prefersReducedMotion()) return done();
    const from = `translate(${x}px,${y}px) rotate(${x / 6}deg)`;
    el.animate([{ transform: from, opacity: 1 }, { transform: `translate(${x * 1.3 + 14}px,${y + 170}px) rotate(${x / 6 + 26}deg)`, opacity: 0 }], { duration: 380, easing: "cubic-bezier(.5,0,.9,.5)" }).finished.then(done, done);
  };
  const down = (e: PointerEvent<HTMLSpanElement>) => {
    if (!onTear || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pull.current = { x: e.clientX, y: e.clientY, off: false, far: 0 };
    setHeld(true);
  };
  const move = (e: PointerEvent<HTMLSpanElement>) => {
    const p = pull.current;
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    const far = Math.hypot(dx, Math.max(0, dy));
    p.far = Math.max(p.far, far);
    if (!p.off && far > RIP) p.off = true;
    if (p.off) place(dx, Math.max(-8, dy), dx / 6);
    else place(0, 0, -rubberBand(dx, 160) / 4, 1 + rubberBand(Math.max(0, dy), 90) / 260);
  };
  const up = (e: PointerEvent<HTMLSpanElement>) => {
    const p = pull.current;
    if (!p) return;
    pull.current = null;
    setHeld(false);
    if (e.type === "pointerup" && (p.off || p.far < 6)) return away(p.off ? e.clientX - p.x : 0, p.off ? Math.max(-8, e.clientY - p.y) : 6);
    const el = ref.current;
    if (!el) return;
    const now = el.style.transform;
    el.style.transform = "";
    if (now && !prefersReducedMotion()) el.animate([{ transform: now }, { transform: "rotate(2deg)" }, { transform: "rotate(-1deg)" }, { transform: "none" }], { duration: 340, easing: "ease-out" });
  };

  return (
    <span
      ref={ref}
      data-su-tab={onTear ? "" : undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      className={cn(
        "@container/tab relative flex h-full min-w-0 flex-1 origin-top items-center justify-center overflow-hidden border-s border-dashed border-(--ink)/45 bg-(--paper) text-(--ink) select-none",
        last && "border-e",
        index === 0 && "border-s-transparent",
        // Sideways pulls are ours on a touch screen, up and down stays the page's.
        onTear && "cursor-grab touch-pan-y transition-[filter] [@media(hover:hover)]:hover:brightness-[1.06]",
        held && "z-10 cursor-grabbing",
      )}
    >
      <span className="max-h-[calc(100%-14px)] overflow-hidden text-[length:var(--tab-type,12.5px)] leading-[1.2] font-bold whitespace-nowrap [writing-mode:vertical-rl]">
        {text}
        {/* The short tabs of a phone would cut a long name. */}
        {note && <span className="hidden font-medium @min-[52px]/tab:block @max-[44rem]/gym:hidden!">{note}</span>}
      </span>
    </span>
  );
}

/** The foot of a small paper: the same tabs without words. */
export function MiniTabs({ id, places, torn, className }: { id: string; places: number; torn: ReadonlySet<number>; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex h-5 items-start gap-px", className)}>
      {Array.from({ length: places }, (_, i) => (torn.has(i) ? <span key={i} className="h-[5px] flex-1 bg-(--paper)" style={{ clipPath: stub(`${id}${i}`) }} /> : <span key={i} className="h-full flex-1 bg-(--paper)" />))}
    </span>
  );
}

/** A tab that has been torn off, lying on its side: what somebody has in their pocket. */
export function Scrap({ id, paper, children, className }: { id: string; paper: Paper; children: ReactNode; className?: string }) {
  return (
    <div style={{ ...paperStyle(paper), clipPath: ragged(id, 8) }} className={cn("bg-(--paper) px-4 pt-5 pb-4 text-(--ink)", className)}>
      {children}
    </div>
  );
}

/** A pass as a card with a hole for every class that is gone. A pass without a count is a card with one long slot. */
export function PunchCard({ pass, children, className }: { pass: Pick<Pass, "classes" | "left" | "name"> | PassKind; children?: ReactNode; className?: string }) {
  const total = pass.classes;
  const used = total !== null && "left" in pass && pass.left !== null ? total - pass.left : 0;
  return (
    <div className={cn("relative bg-(--stock) p-4 text-(--ink)", className)}>
      <p className="font-(family-name:--display) text-[19px] leading-[1.1] font-black tracking-[-0.035em]">{pass.name}</p>
      <div aria-hidden="true" className="mt-3 grid grid-cols-10 gap-1.5">
        {total === null ? (
          <span className="col-span-10 h-5 border-2 border-(--ink) bg-[repeating-linear-gradient(-45deg,var(--ink)_0_2px,transparent_2px_7px)]" />
        ) : (
          Array.from({ length: Math.min(total, 30) }, (_, i) => <span key={i} data-punched={i < used || undefined} className={cn("aspect-square w-full max-w-6 rounded-full border-2 border-(--ink)", i < used && "border-transparent bg-(--wall) shadow-[inset_0_1.500px_2px_rgb(0_0_0/0.45)]")} />)
        )}
      </div>
      {children}
    </div>
  );
}
