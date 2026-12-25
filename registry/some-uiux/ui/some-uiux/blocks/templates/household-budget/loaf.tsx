"use client";
/** @registry part-of="template-household-budget" */
/*
 * The loaf: what is safe to spend, cut into a slice for every day until payday and drawn to scale. Today's slice stands
 * in front with what is left of it, bitten for what has been spent. A longer loaf is more money and a thicker slice is
 * a richer day; the knife marks where the loaf would end if every day since payday had cost the same.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MOTION, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { countAt } from "@/lib/some-uiux/motion-utils";
import { dayText, daysBetween, type Cut } from "./household-budget-utils";

/** The outline of a slice in a box 100 wide and 92 high, as its left and right halves from the top. */
const LEFT = "C22 0 2 6 2 24C2 36 10 40 12 46L10 84Q10 92 18 92L50 92";
const FACE = `M50 0${LEFT}L82 92Q90 92 90 84L88 46C90 40 98 36 98 24C98 6 78 0 50 0Z`;
const CRUMB = "M50 7C27 7 9 11 9 25C9 34 17 38 19 46L17 82Q17 86 21 86L79 86Q83 86 83 82L81 46C83 38 91 34 91 25C91 11 73 7 50 7Z";
/** The same slice drawn out to a thickness of `t`. */
const sweep = (t: number) => `M50 0${LEFT}L${82 + t} 92Q${90 + t} 92 ${90 + t} 84L${88 + t} 46C${90 + t} 40 ${98 + t} 36 ${98 + t} 24C${98 + t} 6 ${78 + t} 0 ${50 + t} 0Z`;
const HOLES = [
  [30, 30, 3.4, 2.2],
  [66, 24, 2.4, 1.6],
  [72, 40, 3, 2],
  [26, 76, 2.6, 1.8],
  [60, 80, 3.4, 1.8],
  [40, 18, 2, 1.4],
  [76, 72, 2, 2.6],
] as const;
/** Bites run along the top from the far corner, six to a slice. */
const BITES = [
  [96, 10],
  [80, 5],
  [63, 8],
  [46, 5],
  [29, 8],
  [11, 10],
] as const;

/** Amounts that glide to their new values, matched by day. */
function useGlide(target: readonly { day: string; amount: number }[]): number[] {
  const key = target.map((t) => `${t.day}:${t.amount}`).join();
  const [shown, setShown] = useState<Record<string, number>>(() => Object.fromEntries(target.map((t) => [t.day, t.amount])));
  const now = useRef(shown);
  useEffect(() => {
    const from = now.current;
    const goal = Object.fromEntries(key.split(",").map((x) => [x.slice(0, 10), Number(x.slice(11))]));
    if (Object.entries(goal).every(([d, a]) => from[d] === a)) return;
    let frame = 0;
    let start = 0;
    const step = (t: number) => {
      start ||= t;
      const k = prefersReducedMotion() ? 1 : Math.min(1, (t - start) / MOTION.travel);
      now.current = Object.fromEntries(Object.entries(goal).map(([d, a]) => [d, countAt(from[d] ?? 0, a, k)]));
      setShown(now.current);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [key]);
  return target.map((t) => shown[t.day] ?? 0);
}

const lengthOf = (c: Cut) => c.today.slice + c.rest.reduce((a, s) => a + s.amount, 0);

export interface LoafProps {
  cut: Cut;
  today: string;
  locale: string;
  money: (minor: number) => string;
  /** The amount that fills the board. Keep it steady while the loaf changes; a longer loaf gets a longer board. */
  full: number;
  /** Where an evenly eaten loaf would end. */
  even?: number;
  /** The loaf as it was, drawn as an outline behind this one. */
  before?: Cut;
  small?: boolean;
  /** A slice after today's was pressed. A shortcut for a mouse: offer the same in a control. */
  onPick?: (day: string) => void;
  className?: string;
}

export function Loaf({ cut: c, today, locale, money, full, even, before, small, onPick, className }: LoafProps) {
  const id = useId().replace(/[^\w-]/g, "");
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(350);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.max(240, Math.round(el.clientWidth))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const F = small ? 78 : w < 640 ? 116 : 196;
  const size = F / 100;
  const pad = 12;
  const gap = small ? 10 : F * 0.25;
  const between = small || w < 640 ? 1.5 : 2.5;
  const k = (w - pad * 2 - F - gap - between * c.rest.length) / Math.max(1, full, lengthOf(c) * 1.03, before ? lengthOf(before) * 1.03 : 0);
  const all = useMemo(() => [{ day: today, amount: c.today.slice }, ...c.rest], [today, c]);
  const amounts = useGlide(all);
  const thick = amounts.map((a) => Math.max(a > 0 ? 1.5 : 0, a * k));
  const top = 12;
  const foot = top + F * 0.92;
  const H = foot + (small ? 14 : 36);
  const first = pad + (thick[0] ?? 0) + gap;
  const starts: number[] = [];
  let x = first;
  for (let i = 1; i < all.length; i++) {
    starts[i] = x;
    x += (thick[i] ?? 0) + between;
  }
  const eaten = c.today.slice > 0 ? Math.min(1, c.today.eaten / c.today.slice) : 0;
  /** How far the bites' mask reaches: over the whole slice, which is a long one when it is the only one left. */
  const reach = Math.max(260, 130 + (thick[0] ?? 0) / size);
  const bites = eaten === 0 ? 0 : Math.max(1, Math.round(eaten * 6));
  const amount = money(c.today.left);
  const narrow = (Math.min(...thick.slice(1).filter(Boolean)) || 0) + between < (w < 640 ? 10.5 : 17);
  /** Under thin slices only Mondays are named, and every other one when a week is shorter than its label. */
  const named = new Set<string>();
  let end = -Infinity;
  if (narrow)
    all.forEach((s, i) => {
      const at = starts[i];
      if (at === undefined || new Date(`${s.day}T00:00:00Z`).getUTCDay() !== 1 || at < end) return;
      named.add(s.day);
      end = at + (w < 640 ? 50 : 60);
    });
  const letter = new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" });
  const right = (cents: number) => first + cents * k + between * Math.max(0, c.rest.length - 1) + F * 0.9;
  // On the last days an even loaf can end inside today's slice.
  const evenAt = even === undefined ? null : Math.min(w - 5, even < c.today.slice ? pad + even * k + F * 0.9 : right(even - c.today.slice));
  const bare = lengthOf(c) <= 0;

  return (
    <div ref={box} dir="ltr" className={cn("w-full", className)}>
      <svg viewBox={`0 0 ${w} ${H}`} aria-hidden="true" preserveAspectRatio="xMinYMid meet" className="block h-full w-full overflow-visible">
        <defs>
          <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--crust-light)" />
            <stop offset=".34" stopColor="var(--crust)" />
            <stop offset="1" stopColor="var(--crust-dark)" />
          </linearGradient>
          <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="-10" y="-20" width={reach} height="130">
            <rect x="-10" y="-20" width={reach} height="130" fill="#fff" />
            {BITES.slice(0, bites).map(([bx, by], i) => (
              <g key={i} fill="#000">
                <circle cx={bx} cy={by} r="12.500" />
                <circle cx={bx + 7} cy={by - 8} r="12" />
                <circle cx={bx + 20} cy={by - 6} r="13" />
              </g>
            ))}
          </mask>
        </defs>

        <rect x="2" y={foot - 2} width={w - 4} height={small ? 9 : 14} rx={small ? 3 : 5} fill="var(--board)" />
        <rect x="2" y={foot + (small ? 4 : 8)} width={w - 4} height={small ? 3 : 4} rx="2" fill="var(--board-edge)" />

        {bare &&
          [0.06, 0.13, 0.17, 0.3, 0.34, 0.52, 0.71, 0.76].map((f, i) => <ellipse key={f} cx={pad + f * (w - pad * 2)} cy={foot - 4} rx={2 + (i % 3) * 1.4} ry={1.6 + (i % 2)} fill={i % 2 ? "var(--crust)" : "var(--crust-light)"} />)}

        {before && lengthOf(before) > 0 && (
          <path
            d={`M${right(0) - F * 0.4} ${top - 5}H${right(Math.max(0, lengthOf(before) - c.today.slice)) - F * 0.22}q${F * 0.27} ${F * 0.04} ${F * 0.27} ${F * 0.25}q0 ${F * 0.14}-${F * 0.1} ${F * 0.2}V${foot - 4}`}
            fill="none"
            stroke="var(--stripe)"
            strokeWidth="1.800"
            strokeDasharray="4 4"
          />
        )}

        {/* From the far end to the near one, so each slice covers the one behind it. */}
        {all
          .map((s, i) => ({ s, i }))
          .slice(1)
          .reverse()
          .map(({ s, i }) =>
            (thick[i] ?? 0) > 0 ? (
              <g key={s.day} onClick={onPick ? () => onPick(s.day) : undefined} className={cn(onPick && "su-loaf-slice cursor-pointer")}>
                <g transform={`translate(${starts[i]} ${top}) scale(${size})`}>
                  <path d={sweep((thick[i] ?? 0) / size)} fill={`url(#${id}c)`} />
                  {c.rest[i - 1]?.fixed && <path d={sweep((thick[i] ?? 0) / size)} fill="var(--butter)" opacity=".32" />}
                  <path d={FACE} fill={i === 1 ? "var(--crust-dark)" : "var(--crumb-edge)"} />
                  {i === 1 && <path d={CRUMB} fill="var(--crumb-edge)" />}
                </g>
                {!small && (!narrow || named.has(s.day)) && (
                  <text x={(starts[i] ?? 0) + F * 0.88 + (thick[i] ?? 0) / 2} y={foot + 28} textAnchor="middle" fontSize={w < 640 ? 12 : 14} fontWeight={c.rest[i - 1]?.fixed ? 700 : 500} fill="var(--linen-ink)">
                    {narrow ? dayText(s.day, locale, { weekday: "short", day: "numeric" }) : (thick[i] ?? 0) > 44 ? dayText(s.day, locale, { weekday: "short" }) : letter.format(new Date(`${s.day}T00:00:00Z`))}
                  </text>
                )}
              </g>
            ) : null,
          )}

        {evenAt !== null && !small && (
          <g transform={`translate(${evenAt} ${foot - 3}) scale(${F / 116})`}>
            <path d="M-6-66H5V0H1Q-6-6-6-20Z" fill="var(--blade)" />
            <path d="M-5-66v-32q0-5 5-5t5 5v32Z" fill="var(--handle)" />
            <path d="M0-92v.1M0-76v.1" stroke="var(--blade)" strokeWidth="3" strokeLinecap="round" />
          </g>
        )}

        {!bare && (thick[0] ?? 0) >= 0 && (
          <g transform={`translate(${pad} ${top + (small ? 1 : 3)}) scale(${size})`}>
            <g mask={`url(#${id}m)`}>
              <path d={sweep(Math.max(5, (thick[0] ?? 0) / size))} fill={`url(#${id}c)`} />
              <path d={FACE} fill="var(--crust)" />
              <path d={CRUMB} fill="var(--crumb)" />
              {HOLES.map(([hx, hy, rx, ry]) => (
                <ellipse key={`${hx}-${hy}`} cx={hx} cy={hy} rx={rx} ry={ry} fill="var(--crumb-hole)" />
              ))}
            </g>
            <text x="50" y={small ? 64 : 60} textAnchor="middle" fontSize={Math.min(small ? 24 : 23, 118 / Math.max(4, amount.length))} fontWeight="700" fill="var(--crumb-ink)" className="[font-family:var(--display)]">
              {amount}
            </text>
            {!small && (
              <text x="50" y="74" textAnchor="middle" fontSize={w < 640 ? 10.2 : 8} fontWeight="600" fill="var(--crumb-ink)">
                left today
              </text>
            )}
          </g>
        )}
      </svg>
    </div>
  );
}

/** One sentence that says what the drawing shows. */
export function loafWords(c: Cut, today: string, payday: string, money: (n: number) => string): string {
  if (c.safe <= 0) return "The board is empty.";
  const plain = c.rest.find((s) => !s.fixed) ?? c.rest[0];
  return `${money(c.today.left)} left today${plain ? `, then ${money(plain.amount)} a day for ${daysBetween(today, payday) - 1} more days` : ""}.`;
}
