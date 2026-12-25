"use client";
/** @registry name="storage-sweep" type="ui" title="Storage Sweep" description="What fills a disk or a plan, drawn as a map of small blocks, and a way to get room back: tick the caches and leftovers you can spare, press Clear, and their blocks crumble out of the map while the rest closes the gap and the figures count down. Works with a real async clear, with a failed state and a rescan." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/sector-scan at dae24ee. */

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, RowShell, TickNumber, prefersReducedMotion, useMotionList } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import { MAP_BLEED, createSweepMap, sizeOf, type SweepMap } from "./storage-sweep-map";

export interface StorageItem {
  id: string;
  label: string;
  /** In the same unit as `capacity`. */
  size: number;
  /** A few words under the label: what it is, or when it was last used. */
  detail?: string;
  /** Can be cleared without losing anything: gets a checkbox. */
  clearable?: boolean;
  /** Any CSS colour, including var(--token). Default: the chart palette in order. */
  color?: string;
}

export interface StorageSweepLabels {
  /** After the figure in use: "of 256.0 GB used". */
  used: (capacity: string) => string;
  rescan: string;
  /** Name of the list, for screen readers. */
  list: (title: string) => string;
  /** The button. Without a size nothing is ticked. */
  clear: (size?: string) => string;
  clearing: string;
  free: (size: string) => string;
  freeAfter: (size: string, after: string) => string;
  nothingLeft: (free: string) => string;
  /** Said while it works and once it is done. */
  clearingSize: (size: string) => string;
  cleared: (size: string) => string;
  scanning: string;
  scanned: string;
  /** When a promise throws without a message. */
  clearFailed: string;
  scanFailed: string;
}

export interface StorageSweepProps {
  items: readonly StorageItem[];
  /** All the room there is, in the same unit as the sizes. */
  capacity: number;
  /** Heading, and the name of the group. Default "Storage". */
  title?: string;
  /** After every figure when `format` is not set. Default "GB". */
  unit?: string;
  /** A size as text. Default one decimal and the unit, "<0.1 GB" for a trace. */
  format?: (size: number) => string;
  /** Clears the ticked ids. Return a promise to show it working; then hand in the new `items`. Throw to say it failed, or an `AbortError` when the person stopped it. Without it there are no checkboxes. */
  onClear?: (ids: string[]) => void | Promise<void>;
  /** Shows Rescan. Return a promise to keep the map scanning until it settles. */
  onRescan?: () => void | Promise<void>;
  /** Every word on the card, for another language. */
  labels?: Partial<StorageSweepLabels>;
  /** Ids ticked at first. Default: everything that can be cleared. */
  defaultSelected?: readonly string[];
  className?: string;
}

const PALETTE = [
  "var(--chart-1, oklch(0.585 0.2 277))",
  "var(--chart-3, oklch(0.66 0.14 160))",
  "var(--chart-2, oklch(0.62 0 0))",
  "var(--chart-4, oklch(0.74 0.15 75))",
  "var(--chart-5, oklch(0.62 0.19 20))",
  "color-mix(in oklch, var(--chart-1, oklch(0.585 0.2 277)) 50%, white)",
  "color-mix(in oklch, var(--chart-3, oklch(0.66 0.14 160)) 50%, white)",
  "color-mix(in oklch, var(--chart-4, oklch(0.74 0.15 75)) 50%, white)",
];

const LABELS: StorageSweepLabels = {
  used: (capacity) => `of ${capacity} used`,
  rescan: "Rescan",
  list: (title) => `${title}, by kind`,
  clear: (size) => (size ? `Clear ${size}` : "Clear"),
  clearing: "Clearing…",
  free: (size) => `${size} free`,
  freeAfter: (size, after) => `${size} free, ${after} after clearing`,
  nothingLeft: (free) => `Nothing left to clear. ${free} free`,
  clearingSize: (size) => `Clearing ${size}`,
  cleared: (size) => `${size} cleared`,
  scanning: "Scanning",
  scanned: "Scan finished",
  clearFailed: "The clearing did not finish. Try again.",
  scanFailed: "The scan did not finish. Try again.",
};
const stopped = (e: unknown) => e instanceof Error && e.name === "AbortError";

const sum = (items: readonly StorageItem[]) => items.reduce((n, i) => n + sizeOf(i.size), 0);

/**
 * StorageSweep: a card with one map and one list. The map never plays on a promise: blocks fall when `items` really
 * shrink, so what is on screen is always what the disk holds.
 */
export function StorageSweep({ items, capacity, title = "Storage", unit = "GB", format, onClear, onRescan, labels, defaultSelected, className }: StorageSweepProps) {
  const uid = useId();
  const words = { ...LABELS, ...labels };
  const text = format ?? ((n: number) => (n > 0 && n < 0.05 ? `<0.1 ${unit}` : `${n.toFixed(1)} ${unit}`));
  const canClear = (i: StorageItem) => !!onClear && !!i.clearable && sizeOf(i.size) > 0;
  // All that can be cleared is ticked at first, also when the items come after mount. What turns up later is never
  // ticked by itself: it would be deleted without anybody having picked it.
  const [picks, setTicked] = useState(defaultSelected && new Set(defaultSelected));
  if (!picks && items.length) setTicked(new Set(items.filter((i) => i.clearable).map((i) => i.id)));
  const ticked: ReadonlySet<string> = picks ?? new Set<string>();
  const [busy, setBusy] = useState<ReadonlySet<string> | null>(null);
  const [scanning, setScanning] = useState(false);
  const [problem, setProblem] = useState("");
  const [said, setSaid] = useState("");
  const [hot, setHot] = useState<string | null>(null);

  // A colour belongs to an item for as long as the card is on screen, so clearing one never recolours the others.
  const [order, setOrder] = useState(() => items.map((i) => i.id));
  const fresh = items.filter((i) => !order.includes(i.id)).map((i) => i.id);
  if (fresh.length) setOrder([...order, ...fresh]);
  const colorOf = (i: StorageItem) => i.color ?? PALETTE[Math.max(0, order.indexOf(i.id)) % PALETTE.length]!;

  const used = sum(items);
  const room = Math.max(0, capacity - used);
  const picked = items.filter((i) => canClear(i) && ticked.has(i.id));
  // Counted from what is in use, not added to the room: a plan over its limit has to get under it first.
  const roomAfter = Math.max(0, capacity - (used - sum(picked)));
  // A row that went away under the pointer or the focus sends no leave event, and must not keep the map dimmed.
  const lit = items.some((i) => i.id === hot && sizeOf(i.size) > 0) ? hot : null;
  const rows = useMotionList(items as StorageItem[], (i) => i.id);

  const canvas = useRef<HTMLCanvasElement>(null);
  const map = useRef<SweepMap | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    if (!canvas.current) return;
    const m = createSweepMap(canvas.current, prefersReducedMotion);
    map.current = m;
    return () => {
      alive.current = false;
      map.current = null;
      m.destroy();
    };
  }, []);
  // Redraws only when a size, a colour or the capacity changed, whatever array the page hands in.
  const drawn = JSON.stringify(items.map((i) => ({ id: i.id, size: i.size, color: colorOf(i) })));
  useEffect(() => map.current?.update(JSON.parse(drawn), capacity), [drawn, capacity]);
  useEffect(() => map.current?.focus(lit), [lit]);
  useEffect(() => map.current?.scan(scanning), [scanning]);

  const clear = async () => {
    if (!picked.length || busy || scanning || !onClear) return;
    const ids = picked.map((i) => i.id);
    const freed = sum(picked);
    setBusy(new Set(ids));
    setProblem("");
    setSaid(words.clearingSize(text(freed)));
    try {
      await onClear(ids);
      if (!alive.current) return;
      setSaid(words.cleared(text(freed)));
      setTicked(new Set([...ticked].filter((id) => !ids.includes(id))));
    } catch (e) {
      if (!alive.current) return;
      setSaid("");
      if (!stopped(e)) setProblem(e instanceof Error && e.message ? e.message : words.clearFailed);
    } finally {
      if (alive.current) setBusy(null);
    }
  };
  const rescan = async () => {
    if (scanning || busy || !onRescan) return;
    setScanning(true);
    setProblem("");
    setSaid(words.scanning);
    try {
      await onRescan();
      if (alive.current) setSaid(words.scanned);
    } catch (e) {
      if (!alive.current) return;
      setSaid("");
      if (!stopped(e)) setProblem(e instanceof Error && e.message ? e.message : words.scanFailed);
    } finally {
      if (alive.current) setScanning(false);
    }
  };

  const anyClearable = items.some(canClear);

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("w-full rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-5", className)}>
      <MotionStyle />
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 id={`${uid}-title`} className="text-[13px] font-medium text-muted-foreground">
            {title}
          </h3>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-[13px] text-muted-foreground">
            <bdi className="text-[28px] leading-8 font-semibold tracking-tight text-foreground">
              <TickNumber value={used} format={text} ms={760} />
            </bdi>
            <bdi className="tabular-nums">{words.used(text(capacity))}</bdi>
          </p>
        </div>
        {onRescan ? (
          <Button variant="ghost" size="sm" loading={scanning} aria-disabled={!!busy || undefined} onClick={rescan} className="-me-1.5 -mt-0.5 aria-disabled:cursor-default aria-disabled:opacity-50 aria-disabled:hover:bg-transparent aria-disabled:active:scale-100">
            {words.rescan}
          </Button>
        ) : null}
      </header>

      <div className="relative mt-4 h-[70px]" onPointerLeave={() => setHot(null)}>
        <canvas
          ref={canvas}
          aria-hidden="true"
          className="absolute inset-x-0 top-0 block w-full"
          style={{ height: `calc(100% + ${MAP_BLEED}px)`, pointerEvents: "none" }}
        />
        {/* The pointer reads the map only, not the room under it that falling blocks use. */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const k = box.width / (e.currentTarget.offsetWidth || 1);
            setHot(map.current?.at((e.clientX - box.left) / k, (e.clientY - box.top) / k) ?? null);
          }}
        />
      </div>

      <ul aria-label={words.list(title)} className="relative -mx-2 mt-3">
        {rows.map((row) => {
          const i = row.item;
          const clearing = busy?.has(i.id) ?? false;
          const tickable = canClear(i);
          const body = (
            <>
              <span aria-hidden="true" className="mt-[5px] size-2.5 flex-none rounded-[3px]" style={{ background: colorOf(i) }} />
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] leading-5 font-medium [overflow-wrap:anywhere]">{i.label}</span>
                {i.detail ? <span className="block text-[12.5px] leading-[18px] text-muted-foreground"><bdi>{i.detail}</bdi></span> : null}
              </span>
              <bdi className="flex-none text-[13px] leading-5 text-muted-foreground">{clearing ? words.clearing : <TickNumber value={sizeOf(i.size)} format={text} />}</bdi>
              {onClear ? (
                <span className="grid h-5 w-4 flex-none place-items-center">
                  {tickable ? (
                    <Checkbox
                      checked={ticked.has(i.id)}
                      aria-disabled={clearing || undefined}
                      onFocus={() => setHot(i.id)}
                      onBlur={() => setHot(null)}
                      onChange={(e) => {
                        const on = e.currentTarget.checked;
                        if (!clearing) setTicked(on ? new Set([...ticked, i.id]) : new Set([...ticked].filter((id) => id !== i.id)));
                      }}
                    />
                  ) : null}
                </span>
              ) : null}
            </>
          );
          const look = cn("flex items-start gap-3 rounded-lg px-2 py-2 transition-[background-color,opacity] duration-(--su-dur) motion-reduce:transition-none", hot === i.id && "bg-muted/70", clearing && "opacity-60");
          return (
            <RowShell key={row.key} row={row} onPointerEnter={() => setHot(i.id)} onPointerLeave={() => setHot(null)}>
              {tickable ? <label className={cn(look, "cursor-pointer")}>{body}</label> : <div className={look}>{body}</div>}
            </RowShell>
          );
        })}
      </ul>

      {onClear ? (
        <footer className="mt-3 flex items-center justify-between gap-4 border-t border-border pt-4">
          <p className={cn("min-w-0 text-[13px] leading-5", problem ? "text-destructive" : "text-muted-foreground")} role={problem ? "alert" : undefined}>
            {problem ||
              (anyClearable ? (
                <bdi className="tabular-nums">
                  {picked.length && !busy ? words.freeAfter(text(room), text(roomAfter)) : words.free(text(room))}
                </bdi>
              ) : (
                <bdi className="tabular-nums">{words.nothingLeft(text(room))}</bdi>
              ))}
          </p>
          <Button loading={!!busy} aria-disabled={!picked.length || scanning || undefined} onClick={clear} className="ms-auto aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:active:scale-100">
            <bdi className="tabular-nums">{words.clear(picked.length ? text(sum(picked)) : undefined)}</bdi>
          </Button>
        </footer>
      ) : null}
      <p role="status" className="sr-only">
        {said}
      </p>
    </section>
  );
}

export default StorageSweep;
