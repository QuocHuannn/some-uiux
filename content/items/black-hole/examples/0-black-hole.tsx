"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { BlackHole, type BlackHoleRef } from "@/components/ui/some-uiux/black-hole/black-hole";
import { Button } from "@/components/ui/some-uiux/button";
import { useFlip } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";

export const title = "Black Hole";
export const flush = true;

interface Memo {
  id: string;
  name: string;
  length: string;
  size: string;
  /** Bar heights of the little waveform, 0..1. */
  wave: number[];
  tint: string;
}

const wave = (seed: number) => Array.from({ length: 18 }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin(seed * 1.7 + i * 0.9) * Math.cos(seed * 0.6 + i * 0.37)));

const MEMOS: Memo[] = [
  { id: "m1", name: "Kiln temps, batch 4", length: "2:14", size: "1.1 MB", wave: wave(1), tint: "var(--chart-1)" },
  { id: "m2", name: "Glaze idea, speckled", length: "0:48", size: "0.4 MB", wave: wave(2), tint: "var(--chart-3)" },
  { id: "m3", name: "Call with the clay supplier", length: "11:02", size: "5.6 MB", wave: wave(3), tint: "var(--chart-4)" },
  { id: "m4", name: "Wheel noise test", length: "0:19", size: "0.2 MB", wave: wave(4), tint: "var(--chart-5)" },
  { id: "m5", name: "Workshop intro, take 2", length: "3:37", size: "1.8 MB", wave: wave(5), tint: "var(--chart-1)" },
  { id: "m6", name: "Market stall prices", length: "1:05", size: "0.5 MB", wave: wave(6), tint: "var(--chart-3)" },
  { id: "m7", name: "Firing schedule, slow cool", length: "4:51", size: "2.4 MB", wave: wave(7), tint: "var(--chart-4)" },
];

export default function BlackHoleExample() {
  const effect = useRef<BlackHoleRef>(null);
  const tiles = useRef<Record<string, HTMLLIElement | undefined>>({});
  const grid = useRef<HTMLUListElement>(null);
  const trash = useRef<HTMLButtonElement>(null);
  const [memos, setMemos] = useState(MEMOS);
  const [picked, setPicked] = useState<string[]>(["m2", "m4"]);
  const [busy, setBusy] = useState(false);
  const [removed, setRemoved] = useState<Memo[] | null>(null);
  const [said, setSaid] = useState("");
  const returning = useRef<string[]>([]);
  useFlip(grid);

  const remove = async () => {
    if (busy || !picked.length) return;
    const ids = picked;
    const els = ids.map((id) => tiles.current[id]).filter((e): e is HTMLLIElement => Boolean(e));
    // A focused tile is about to go: hand focus to the grid first.
    if (els.some((el) => el.contains(document.activeElement))) grid.current?.focus();
    setBusy(true);
    await effect.current?.vanish(els, { center: trash.current });
    const gone = memos.filter((m) => ids.includes(m.id));
    setMemos((all) => all.filter((m) => !ids.includes(m.id)));
    setPicked([]);
    setRemoved(gone);
    setSaid(`${gone.length} ${gone.length === 1 ? "memo" : "memos"} moved to the bin`);
    setBusy(false);
  };

  const undo = () => {
    if (!removed || busy) return;
    const ids = new Set(removed.map((m) => m.id));
    // Undo is about to disappear: the grid keeps focus.
    grid.current?.focus();
    setMemos(MEMOS.filter((m) => ids.has(m.id) || memos.some((x) => x.id === m.id)));
    setRemoved(null);
    setBusy(true);
    returning.current = [...ids];
    setSaid(`${ids.size} ${ids.size === 1 ? "memo" : "memos"} restored`);
  };

  // The restored tiles are in the DOM now: hide them before paint and spin them back out.
  useLayoutEffect(() => {
    if (!returning.current.length) return;
    const els = returning.current.map((id) => tiles.current[id]).filter((e): e is HTMLLIElement => Boolean(e));
    returning.current = [];
    effect.current?.restore(els, { center: trash.current }).then(() => setBusy(false));
  }, [memos]);

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const onKey = (e: KeyboardEvent<HTMLUListElement>) => {
    if ((e.key === "Delete" || e.key === "Backspace") && picked.length) {
      e.preventDefault();
      void remove();
    }
  };

  return (
    <div className="mx-auto w-full max-w-[640px] px-4 py-10 sm:py-14">
      <div className="rounded-[16px] border border-border bg-card">
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-medium">Voice memos</p>
            <p className="text-[12.5px] text-muted-foreground">{picked.length ? `${picked.length} selected, Delete key works too` : `${memos.length} recordings`}</p>
          </div>
          <Button ref={trash} variant="secondary" size="sm" aria-disabled={busy || !picked.length || undefined} onClick={remove} className="aria-disabled:opacity-50">
            Move to bin{picked.length ? ` (${picked.length})` : ""}
          </Button>
        </div>
        <BlackHole ref={effect}>
          <ul ref={grid} tabIndex={-1} aria-label="Voice memos" onKeyDown={onKey} className="grid grid-cols-2 gap-2 p-3 outline-none sm:grid-cols-3">
            {memos.map((m) => {
              const on = picked.includes(m.id);
              return (
                <li
                  key={m.id}
                  data-su-flip={m.id}
                  ref={(el) => {
                    tiles.current[m.id] = el ?? undefined;
                  }}
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggle(m.id)}
                    className={cn(
                      "grid w-full cursor-pointer gap-2 rounded-[12px] border p-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      on ? "border-foreground/40 bg-muted" : "border-border bg-card [@media(hover:hover)]:hover:bg-muted/50",
                    )}
                  >
                    <span className="flex h-9 items-center gap-[2px] rounded-[8px] bg-muted/70 px-2" aria-hidden>
                      {m.wave.map((h, i) => (
                        <span key={i} className="w-full rounded-full" style={{ height: `${Math.round(h * 100)}%`, background: m.tint }} />
                      ))}
                    </span>
                    <span className="flex items-start gap-2">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-medium">{m.name}</span>
                        <span className="block text-[12px] text-muted-foreground tabular-nums">
                          {m.length} · {m.size}
                        </span>
                      </span>
                      <span aria-hidden className={cn("mt-0.5 grid size-4 flex-none place-items-center rounded-full border", on ? "border-foreground bg-foreground text-background" : "border-foreground/30")}>
                        {on && (
                          <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                            <path d="m4 8.5 2.5 2.5L12 5.5" />
                          </svg>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </BlackHole>
        <div className="flex min-h-12 items-center gap-3 border-t border-border px-4 py-2">
          <span role="status" className="min-w-0 flex-1 text-[12.5px] text-muted-foreground">{said || "Pick memos, then move them to the bin."}</span>
          {removed && (
            <Button variant="ghost" size="sm" onClick={undo}>
              Undo
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
