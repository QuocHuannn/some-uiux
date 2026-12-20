"use client";

import { useState, type ReactNode } from "react";
import { Bookshelf, type BookshelfBook } from "@/components/ui/some-uiux/bookshelf/bookshelf";

export const title = "Your own covers";

type Motif = "sun" | "waves" | "leaf" | "grid";

function Art({ motif, ink }: { motif: Motif; ink: string }) {
  const common = { fill: "none", stroke: ink, strokeWidth: 2, strokeLinecap: "round" as const };
  const shapes: Record<Motif, ReactNode> = {
    sun: (
      <>
        <circle cx="50" cy="50" r="18" {...common} />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6;
          // Rounded, so the server and the browser print the same numbers.
          const at = (r: number, f: (n: number) => number) => (50 + f(a) * r).toFixed(2);
          return <line key={i} x1={at(26, Math.cos)} y1={at(26, Math.sin)} x2={at(34, Math.cos)} y2={at(34, Math.sin)} {...common} />;
        })}
      </>
    ),
    waves: (
      <>
        {[30, 44, 58, 72].map((y) => (
          <path key={y} d={`M14 ${y} q9 -8 18 0 t18 0 t18 0 t18 0`} {...common} />
        ))}
      </>
    ),
    leaf: (
      <>
        <path d="M50 84 C 20 60 24 28 50 14 C 76 28 80 60 50 84 Z" {...common} />
        <path d="M50 84 V 26 M50 44 l-12 -8 M50 56 l14 -9 M50 68 l-14 -8" {...common} />
      </>
    ),
    grid: (
      <>
        {[22, 40, 58, 76].map((p) => (
          <g key={p}>
            <line x1={p} y1="18" x2={p} y2="82" {...common} strokeWidth={1.4} />
            <line x1="18" y1={p} x2="82" y2={p} {...common} strokeWidth={1.4} />
          </g>
        ))}
        <circle cx="58" cy="40" r="7" fill={ink} />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 100 100" className="size-full" aria-hidden>
      {shapes[motif]}
    </svg>
  );
}

const SHELF: { id: string; title: string; author: string; motif: Motif; bg: string; ink: string; height: number; thickness: number; recipes: number }[] = [
  { id: "breakfasts", title: "Slow Breakfasts", author: "Lotte Verhoeven", motif: "sun", bg: "oklch(0.86 0.1 85)", ink: "oklch(0.36 0.08 50)", height: 214, thickness: 40, recipes: 48 },
  { id: "coast", title: "Food from the Coast", author: "Brigid Ó Néill", motif: "waves", bg: "oklch(0.42 0.07 230)", ink: "oklch(0.92 0.04 210)", height: 232, thickness: 48, recipes: 72 },
  { id: "greens", title: "Mostly Greens", author: "Ravi Menon", motif: "leaf", bg: "oklch(0.55 0.09 150)", ink: "oklch(0.95 0.04 130)", height: 222, thickness: 36, recipes: 60 },
  { id: "bakes", title: "One Tin Bakes", author: "Agnes Holm", motif: "grid", bg: "oklch(0.93 0.02 60)", ink: "oklch(0.45 0.12 30)", height: 204, thickness: 42, recipes: 35 },
];

const BOOKS: BookshelfBook[] = SHELF.map((b) => ({
  id: b.id,
  title: b.title,
  author: b.author,
  height: b.height,
  thickness: b.thickness,
  spine: (
    <div className="flex h-full flex-col items-center justify-between py-3" style={{ background: b.bg, color: b.ink }}>
      <span className="size-5">
        <Art motif={b.motif} ink={b.ink} />
      </span>
      <span className="min-h-0 flex-1 truncate py-2 text-[12px] font-semibold tracking-wide [writing-mode:vertical-rl]">{b.title}</span>
    </div>
  ),
  cover: (
    <div className="flex h-full flex-col p-4" style={{ background: b.bg, color: b.ink }}>
      <span className="text-[11px] font-semibold tracking-[0.16em] uppercase opacity-80">{b.author}</span>
      <span className="mx-auto my-auto size-[62%]">
        <Art motif={b.motif} ink={b.ink} />
      </span>
      <span className="text-[17px] leading-tight font-semibold text-balance">{b.title}</span>
    </div>
  ),
}));

export default function YourOwnCoversExample() {
  const [open, setOpen] = useState<string | null>(null);
  const picked = SHELF.find((b) => b.id === open);
  return (
    <div className="mx-auto grid w-full max-w-[640px] items-end gap-6 py-6 sm:grid-cols-[minmax(0,1fr)_200px]">
      <Bookshelf label="Cookbooks" books={BOOKS} value={open} onValueChange={setOpen} gap={6} />
      <div aria-live="polite" className="rounded-xl border border-border bg-card p-4 text-[13px] shadow-xs">
        {picked ? (
          <>
            <p className="font-medium">{picked.title}</p>
            <p className="text-muted-foreground">{picked.author}</p>
            <p className="mt-3 text-muted-foreground tabular-nums">{picked.recipes} recipes</p>
          </>
        ) : (
          <p className="text-muted-foreground">Four cookbooks with covers drawn for them. Pick one to see how many recipes it holds.</p>
        )}
      </div>
    </div>
  );
}
