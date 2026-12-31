"use client";
/** @registry name="uploader" type="ui" title="Uploader" description="A managed multi-file drop: files held over the card open a seat each, fly into it when let go and become rows with a type badge, progress and time left, done, failed with Retry, or rejected with the reason, and a footer with the count and Clear." */
/**
 * One card: the drop area (FileDrop: a button, so click, Enter or Space opens the picker), the list of files under
 * it (FileItem rows), and a footer. The whole card takes a drop. Files held over it open one empty seat each, as high as
 * a row; let go and each badge flies from the pointer into its seat, and the seat is its row, so nothing jumps. The
 * upload does not wait for the flight. Uploads run through `onUpload` (simulated when it is left out), at most
 * `concurrency` at once; a rejected promise fails the row and Retry calls it again; Remove aborts it. The list can be
 * controlled (`items` and `onChange`). One polite live region says when a file is done, failed or not added.
 */
// The seats and the flight are adapted from knowns-dev/knowns-ui (MIT, Copyright (c) 2026 Knowns Lab)
// registry/knowns/ui/knowns/uploader/uploader.tsx at d30e80d.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, Fold, MOTION, MotionStyle, prefersReducedMotion, RowShell, useMotionList } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { FileDrop, FileItem, acceptHint, validateFiles, type FileDropDrag } from "../file-drop";
import {
  announceFor,
  dropTitle,
  formatTimeLeft,
  nextToStart,
  secondsLeft,
  simulateUpload,
  uploadBadge,
  uploadReducer,
  uploadSummary,
  type BadgeKind,
  type UploadAction,
  type UploadFn,
  type UploadItem,
  type UploadStatus,
} from "./uploader-utils";

export { dropTitle, formatTimeLeft, nextToStart, rejectMessage, secondsLeft, simulateUpload, uploadBadge, uploadReducer, uploadSummary } from "./uploader-utils";
export type { BadgeKind, UploadAction, UploadFn, UploadItem, UploadRules, UploadStatus, UploadTone } from "./uploader-utils";

export interface UploaderProps {
  /** Same syntax as <input accept>: ".pdf,image/*". Also filters the picker. */
  accept?: string;
  /** Bytes. A larger file is listed as rejected ("Too large, max 25 MB"). */
  maxSize?: number;
  /** Rows the list holds, rejected ones aside. Files past it are listed as rejected. */
  maxFiles?: number;
  /** Sends one file: report 0 to 100 through onProgress, resolve when stored, reject to fail the row (its message is shown). Simulated when left out. */
  onUpload?: UploadFn;
  /** Uploads at once. Default 3. */
  concurrency?: number;
  /** The list, controlled. Pair with onChange. */
  items?: UploadItem[];
  /** The list to start from, uncontrolled. */
  defaultItems?: UploadItem[];
  /** Every change to the list: added, progress, done, failed, retried, removed, cleared. */
  onChange?: (items: UploadItem[]) => void;
  /** The drop area's second line. Default from accept, maxSize and maxFiles, e.g. "PDF, PNG up to 25 MB, 10 files max". */
  hint?: ReactNode;
  /** The drop area's main line at rest. Default "Drop files here or browse". */
  label?: ReactNode;
  /** Plays a sample drop of four files once it scrolls into view, for docs and landing pages. Your onUpload is not called for them. */
  autoplay?: boolean;
  disabled?: boolean;
  className?: string;
}

/* ── The badge ── */

const BADGE: Record<BadgeKind, string> = {
  pdf: "bg-red-500/12 text-red-700 dark:text-red-300",
  image: "bg-fuchsia-500/12 text-fuchsia-700 dark:text-fuchsia-300",
  sheet: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  video: "bg-orange-500/12 text-orange-700 dark:text-orange-300",
  doc: "bg-blue-500/12 text-blue-700 dark:text-blue-300",
  other: "bg-muted text-muted-foreground",
};

/** The type of a file as a coloured tile: "PDF", "PNG", "XLSX". */
export function UploadBadge({ name, className }: { name: string; className?: string }) {
  const { kind, label } = uploadBadge(name);
  return (
    <span aria-hidden data-kind={kind} className={cn("grid size-9 flex-none place-items-center rounded-[10px] text-[11px] leading-none font-semibold tracking-[0.02em]", BADGE[kind], className)}>
      {label}
    </span>
  );
}

/* ── The fan: three small documents that spread while files are held over the area ── */

const SHEET = "absolute top-1/2 left-1/2 -mt-[11px] -ml-[8.5px] h-[22px] w-[17px] rounded-[4px] bg-card shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_16%,transparent),0_1px_2px_rgb(0_0_0/0.06)]";
const SPREAD = "transition-[translate,rotate,color] duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none";

function Lines() {
  return (
    <span aria-hidden className="absolute inset-x-[4px] top-[6px] flex flex-col gap-[3px]">
      <span className="h-px w-full rounded-full bg-current opacity-60" />
      <span className="h-px w-full rounded-full bg-current opacity-60" />
      <span className="h-px w-2/3 rounded-full bg-current opacity-60" />
    </span>
  );
}

/** The drop area's icon. `open` spreads the two back sheets out from behind the front one; with reduced motion it stays closed. */
export function FanGlyph({ open, className }: { open: boolean; className?: string }) {
  return (
    <span aria-hidden className={cn("relative block h-10 w-14 text-muted-foreground", className)}>
      <span className={cn(SHEET, SPREAD, "-translate-x-[3px] -rotate-6", open && "motion-safe:-translate-x-[13px] motion-safe:translate-y-[1px] motion-safe:-rotate-[14deg]")} />
      <span className={cn(SHEET, SPREAD, "translate-x-[3px] rotate-6", open && "motion-safe:translate-x-[13px] motion-safe:translate-y-[1px] motion-safe:rotate-[14deg]")} />
      <span className={cn(SHEET, SPREAD, open ? "text-[var(--ring)] motion-safe:-translate-y-[3px]" : "text-muted-foreground")}>
        <Lines />
      </span>
    </span>
  );
}

/* ── The sample drop ── */

const SAMPLE: { name: string; size: number; type: string; fail?: string }[] = [
  { name: "renewal-terms.pdf", size: 2_450_000, type: "application/pdf" },
  { name: "storefront-hero.png", size: 3_120_000, type: "image/png" },
  { name: "march-ledger.xlsx", size: 842_000, type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", fail: "Connection lost at 61%" },
  { name: "site-walkthrough.mov", size: 48_600_000, type: "video/quicktime" },
];

function sampleFile(s: (typeof SAMPLE)[number]): File {
  const f = new File([], s.name, { type: s.type });
  // A stand-in with the size a real one would have; nothing is read from it.
  Object.defineProperty(f, "size", { value: s.size });
  return f;
}

const DOT: Record<string, string> = {
  idle: "bg-muted-foreground/60",
  busy: "bg-sky-500",
  done: "bg-emerald-500",
  error: "bg-red-500",
};

/* ── The seats ── */

/** Seats opened for held files, at most: past this the card would run away from the pointer. */
const SEATS = 4;
/** Seats for `held` files: one when the browser does not say how many. */
const seatsFor = (held: number) => Math.min(SEATS, Math.max(1, held));
/** The padding around a row, the same around a seat. */
const ROW_PAD = "px-px pt-px pb-2";

/** An empty place in the list. A hidden row inside gives it the height of the row that will take it. */
function Seat() {
  return (
    <li className={ROW_PAD}>
      <div className="relative rounded-xl border border-dashed border-[color-mix(in_srgb,var(--ring)_70%,transparent)] bg-[color-mix(in_srgb,var(--ring)_4%,transparent)]">
        <span className="absolute top-[11px] left-[11px] size-9 rounded-[10px] border border-dashed border-[color-mix(in_srgb,var(--ring)_70%,transparent)]" />
        <span className="absolute top-[17px] left-[59px] h-2 w-2/5 rounded-full bg-[color-mix(in_srgb,var(--ring)_14%,transparent)]" />
        <span className="absolute top-[37px] left-[59px] h-1.5 w-1/4 rounded-full bg-[color-mix(in_srgb,var(--ring)_9%,transparent)]" />
        <span className="absolute top-[69px] right-12 left-[59px] h-1 rounded-full bg-[color-mix(in_srgb,var(--ring)_9%,transparent)]" />
        <div className="invisible -m-px">
          <FileItem name="-" size={0} progress={0} status="uploading" timeLeft="-" announce={false} />
        </div>
      </div>
    </li>
  );
}

/** Files let go over the card, waiting for their rows: where from (screen px), or null for the drop area's icon. */
interface Landing {
  ids: string[];
  from: { x: number; y: number } | null;
  /** How high a seat was, so a row of another height settles instead of jumping. */
  seat: number;
  /** How far the seats still had to open, so a quick drop goes on opening from there. */
  short: number;
}

const play = (el: Element, frames: Keyframe[], opts: KeyframeAnimationOptions) => {
  if (typeof el.animate !== "function") return;
  el.animate(frames, opts).finished?.catch(() => {});
};

/* ── Uploader ── */

export function Uploader({
  accept,
  maxSize,
  maxFiles,
  onUpload,
  concurrency = 3,
  items: itemsProp,
  defaultItems,
  onChange,
  hint,
  label,
  autoplay = false,
  disabled = false,
  className,
}: UploaderProps) {
  const controlled = itemsProp !== undefined;
  const [own, setOwn] = useState<UploadItem[]>(() => defaultItems ?? []);
  const items = controlled ? itemsProp : own;
  const latest = useRef(items);
  useLayoutEffect(() => {
    latest.current = items;
  });
  const onChangeRef = useRef(onChange);
  const onUploadRef = useRef(onUpload);
  useLayoutEffect(() => {
    onChangeRef.current = onChange;
    onUploadRef.current = onUpload;
  });

  const dispatch = useCallback(
    (action: UploadAction) => {
      const next = uploadReducer(latest.current, action);
      if (next === latest.current) return;
      latest.current = next;
      if (!controlled) setOwn(next);
      onChangeRef.current?.(next);
    },
    [controlled],
  );

  const prefix = useId();
  const seq = useRef(0);
  const rules = { accept, maxSize, maxFiles };
  const rulesRef = useRef(rules);
  useLayoutEffect(() => {
    rulesRef.current = { accept, maxSize, maxFiles };
  });

  // Rows of one drop rise one after another: the delay of each new row, by id.
  const [delays, setDelays] = useState<ReadonlyMap<string, number>>(() => new Map());
  // Rows that took a seat already opened for them: they stand at full height at once.
  const [seated, setSeated] = useState<ReadonlySet<string>>(() => new Set());
  const landing = useRef<Landing | null>(null);
  const add = useCallback(
    (files: File[], drop?: { seats: number } & Omit<Landing, "ids">) => {
      if (!files.length) return;
      const ids = files.map(() => `${prefix}${++seq.current}`);
      const step = files.length > 1 ? Math.min(45, 240 / (files.length - 1)) : 0;
      if (step) setDelays((m) => new Map([...m, ...ids.map((id, i) => [id, Math.round(i * step)] as const)]));
      if (drop?.seats) {
        const took = ids.slice(0, drop.seats);
        setSeated((s) => new Set([...s, ...took]));
        landing.current = { ids: took, from: drop.from, seat: drop.seat, short: drop.short };
      }
      dispatch({ type: "add", files, ids, rules: rulesRef.current });
    },
    [dispatch, prefix],
  );

  /* The runner: start queued rows under the cap; restart a row left uploading without a request (StrictMode remount). */
  const running = useRef(new Map<string, AbortController>());
  const samples = useRef(new Map<string, (typeof SAMPLE)[number]>());
  const begin = useCallback(
    (item: UploadItem) => {
      const ctl = new AbortController();
      running.current.set(item.id, ctl);
      dispatch({ type: "start", id: item.id, now: performance.now() });
      const sample = samples.current.get(item.id);
      const send: UploadFn = sample ? (f, p, s) => simulateUpload(f, p, s, { fail: sample.fail, failAt: 61, speed: 900_000 }) : (onUploadRef.current ?? ((f, p, s) => simulateUpload(f, p, s)));
      const finish = (action: UploadAction) => {
        if (ctl.signal.aborted || running.current.get(item.id) !== ctl) return;
        running.current.delete(item.id);
        dispatch(action);
      };
      let call: Promise<unknown>;
      try {
        call = Promise.resolve(send(item.file, (pct) => !ctl.signal.aborted && dispatch({ type: "progress", id: item.id, progress: pct, now: performance.now() }), ctl.signal));
      } catch (e) {
        call = Promise.reject(e);
      }
      call.then(
        () => finish({ type: "done", id: item.id }),
        (e: unknown) => finish({ type: "fail", id: item.id, error: e instanceof Error ? e.message : typeof e === "string" ? e : undefined }),
      );
    },
    [dispatch],
  );

  useEffect(() => {
    const map = running.current;
    // A row that left the list, or is no longer uploading, gives up its request.
    for (const [id, ctl] of map) {
      const it = items.find((x) => x.id === id);
      if (!it || it.status !== "uploading") {
        ctl.abort();
        map.delete(id);
      }
    }
    for (const it of items) if (it.status === "uploading" && !map.has(it.id)) begin(it);
    for (const id of nextToStart(items, concurrency)) {
      const it = items.find((x) => x.id === id);
      if (it) begin(it);
    }
  }, [items, concurrency, begin]);

  useEffect(() => {
    const map = running.current;
    return () => {
      map.forEach((c) => c.abort());
      map.clear();
    };
  }, []);

  /* Autoplay: once in view, hold four files over the area, drop them, let them run. */
  const root = useRef<HTMLDivElement>(null);
  // Files held over the card (0: some, the browser does not say how many), by a person or by the sample.
  const [holding, setHeld] = useState<number | undefined>(undefined);
  const [dragging, setDragging] = useState(false);
  const held = disabled && dragging ? undefined : holding;
  // Grows on every drop: the seats are gone on the frame the rows take their place.
  const [drops, setDrops] = useState(0);
  const seatSize = () => {
    const list = root.current?.querySelector<HTMLElement>("[data-upload-seats]");
    const shown = list?.parentElement;
    return { seat: list?.firstElementChild?.getBoundingClientRect().height ?? 0, short: shown ? Math.max(0, shown.scrollHeight - shown.parentElement!.getBoundingClientRect().height) : 0 };
  };
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!autoplay || !root.current) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let started = false;
    const play = () => {
      started = true;
      setPlaying(true);
      const drop = () => {
        setHeld(undefined);
        setDrops((n) => n + 1);
        const files = SAMPLE.map(sampleFile);
        const first = seq.current + 1;
        SAMPLE.forEach((s, i) => samples.current.set(`${prefix}${first + i}`, s));
        add(files, prefersReducedMotion() ? undefined : { seats: seatsFor(files.length), ...seatSize(), from: null });
      };
      if (prefersReducedMotion()) return drop();
      timers.push(setTimeout(() => setHeld(SAMPLE.length), 500));
      timers.push(setTimeout(drop, 1400));
    };
    const io = typeof IntersectionObserver === "function" ? new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && !started && (io?.disconnect(), play()), { threshold: 0.4 }) : null;
    if (io) io.observe(root.current);
    else play();
    return () => {
      io?.disconnect();
      timers.forEach(clearTimeout);
      setHeld(undefined);
    };
  }, [autoplay, add, prefix]);

  /* One live region. Quiet while the sample plays by itself; a person's own action turns it on. */
  const [message, setMessage] = useState("");
  const seen = useRef<Map<string, UploadStatus> | null>(null);
  useEffect(() => {
    const prev = seen.current;
    const next = new Map(items.map((it) => [it.id, it.status] as const));
    seen.current = next;
    if (!prev || playing) return;
    const said = items.map((it) => announceFor(prev.get(it.id), it)).filter(Boolean);
    if (said.length) setMessage(said.join(" "));
  }, [items, playing]);
  const person = () => playing && setPlaying(false);

  /* The landing: each badge flies from the pointer to its seat, and the words come in as it arrives. */
  useLayoutEffect(() => {
    const land = landing.current;
    const el = root.current;
    landing.current = null;
    if (!land || !el || prefersReducedMotion()) return;
    const icon = el.querySelector("[data-upload-fan]")?.getBoundingClientRect();
    const from = land.from ?? (icon ? { x: icon.left + icon.width / 2, y: icon.top + icon.height / 2 } : null);
    if (!from) return;
    const mid = (land.ids.length - 1) / 2;
    const step = Math.min(45, 240 / land.ids.length);
    const list = el.querySelector("ul[aria-label]");
    const clip = (px: number) => ({ marginBottom: `${-px}px`, clipPath: `inset(-999px -99px ${px}px)` });
    if (list && land.short > 1) play(list, [clip(land.short), clip(0)], { duration: MOTION.glide, easing: EASE.glide });
    const found = [...el.querySelectorAll<HTMLElement>("[data-upload-paper]")];
    land.ids.forEach((id, i) => {
      const paper = found.find((n) => n.dataset.uploadPaper === id);
      const shell = paper?.closest("li");
      if (!paper || !shell) return;
      const b = paper.getBoundingClientRect();
      const x = from.x - b.left - b.width / 2 + (i - mid) * 9;
      const y = from.y - b.top - b.height / 2;
      const delay = Math.round(i * step);
      play(paper, [{ transform: `translate(${x}px, ${y}px) rotate(${(i - mid) * 7}deg)` }, { transform: "none" }], { duration: MOTION.glide, easing: EASE.glide, delay, fill: "backwards" });
      // The words wait until the badge is past them.
      for (const n of paper.parentElement?.children ?? []) if (n !== paper) play(n, [{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.base, easing: EASE.out, delay: delay + MOTION.fast, fill: "backwards" });
      // A rejected file has no progress line, so its row is lower than the seat it took.
      const h = shell.getBoundingClientRect().height;
      if (land.seat && Math.abs(h - land.seat) > 1) play(shell, [{ height: `${land.seat}px` }, { height: `${h}px` }], { duration: MOTION.glide, easing: EASE.glide });
    });
  }, [items]);

  /* The whole card takes a drop, so these run before the drop area's own. A counter, not a flag: dragenter and dragleave
     fire for every child. What changes under the pointer while files are held takes no pointer events, or a node removed
     in the middle of a drag would never fire its leave. */
  const depth = useRef(0);
  const holdsFiles = (e: DragEvent) => [...e.dataTransfer.types].includes("Files");
  const letGo = () => {
    depth.current = 0;
    setDragging(false);
    setHeld(undefined);
  };
  const onDrop = (files: File[], from: Landing["from"]) => {
    person();
    const size = seatSize();
    const seats = dragging && held !== undefined ? seatsFor(held) : 0;
    letGo();
    setDrops((n) => n + 1);
    // The files that pass come first, then the ones turned away, as from the picker.
    const { accepted } = validateFiles(files, { accept });
    add([...accepted, ...files.filter((f) => !accepted.includes(f))], { seats, ...size, from });
  };
  const seats = held === undefined ? 0 : seatsFor(held);
  const [lastSeats, setLastSeats] = useState(0);
  if (seats && seats !== lastSeats) setLastSeats(seats);

  /** Before a control goes away: focus moves to the next row's Remove, else the one before, else the drop area. */
  const dropArea = () => root.current?.querySelector<HTMLElement>("[data-upload-area] button")?.focus({ preventScroll: true });
  const removers = () => [...(root.current?.querySelectorAll<HTMLElement>("li[data-upload-row]:not([data-exiting])") ?? [])].map((li) => ({ li, btn: [...li.querySelectorAll<HTMLElement>("button")].at(-1) }));

  const rows = useMotionList(items, (it) => it.id);
  const now = uploadSummary(items);
  // The footer keeps its last words while it folds away with the list.
  const [sum, setSum] = useState(now);
  if (items.length && (now.label !== sum.label || now.tone !== sum.tone)) setSum(now);
  const clearable = items.some((it) => it.status === "done" || it.status === "failed" || it.status === "rejected");
  const shownHint = hint ?? acceptHint(accept, maxSize, maxFiles);

  return (
    <div
      ref={root}
      data-over={held !== undefined || undefined}
      // Turned off, it still counts, since it may be turned on or off while files are held over it.
      onDragEnterCapture={(e) => {
        if (!holdsFiles(e)) return;
        if (!disabled) {
          e.preventDefault();
          e.stopPropagation();
        }
        depth.current++;
        // The number of files is readable on enter in most browsers; the names are not until the drop.
        if (depth.current > 1) return;
        setDragging(true);
        setHeld([...e.dataTransfer.items].filter((i) => i.kind === "file").length);
      }}
      onDragOverCapture={(e) => {
        if (!holdsFiles(e)) return;
        // Turned off, it refuses the drop: without this the browser would leave the page to open the file.
        e.preventDefault();
        if (!disabled) e.stopPropagation();
        e.dataTransfer.dropEffect = disabled ? "none" : "copy";
      }}
      onDragLeaveCapture={(e) => {
        if (!holdsFiles(e)) return;
        if (!disabled) e.stopPropagation();
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) letGo();
      }}
      onDropCapture={(e) => {
        if (!holdsFiles(e)) return;
        if (disabled) return letGo();
        e.preventDefault();
        e.stopPropagation();
        onDrop([...e.dataTransfer.files], { x: e.clientX, y: e.clientY });
      }}
      className={cn("isolate flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-card shadow-xs", className)}
    >
      <MotionStyle />
      <div data-upload-area="" className="p-3 [&_button>*]:pointer-events-none">
        <FileDrop
          accept={accept}
          disabled={disabled}
          announce={false}
          dragPreview={held}
          hint={shownHint}
          onFiles={(fs) => {
            person();
            add(fs);
          }}
          onReject={(rs) => {
            person();
            add(rs.map((r) => r.file));
          }}
          icon={(d: FileDropDrag) => (
            <span data-upload-fan="" className="mb-0.5">
              <FanGlyph open={d.over} />
            </span>
          )}
          label={(d: FileDropDrag) =>
            d.over ? (
              <span className="font-medium">{dropTitle(d.count)}</span>
            ) : (
              (label ?? (
                <>
                  Drop files here or <span className="font-medium underline decoration-[color-mix(in_srgb,var(--foreground)_30%,transparent)] underline-offset-[3px]">browse</span>
                </>
              ))
            )
          }
        />
      </div>

      {rows.length > 0 && (
        <ul aria-label="Files" className={cn("flex flex-col px-3 pb-1", held !== undefined && "pointer-events-none")}>
          {rows.map((row) => {
            const it = row.item;
            const sat = seated.has(it.id);
            const delay = row.entering && !sat ? (delays.get(it.id) ?? 0) : 0;
            return (
              <RowShell key={row.key} data-upload-row="" row={sat ? { entering: false, exiting: row.exiting } : row} delay={delay} className={cn(sat && !row.exiting && "grid-cols-[minmax(0,1fr)] [&>*]:overflow-visible!")} innerClassName={ROW_PAD}>
                <FileItem
                  name={it.name}
                  size={it.size}
                  status={it.status === "queued" ? "uploading" : it.status}
                  progress={it.status === "queued" ? 0 : it.progress}
                  timeLeft={it.status === "queued" ? "Waiting" : formatTimeLeft(secondsLeft(it)) || "Starting"}
                  error={it.error}
                  leading={
                    <span data-upload-paper={it.id} className="relative z-10 flex-none rounded-[10px] bg-card dark:bg-[color-mix(in_srgb,var(--muted)_35%,var(--card))]">
                      <UploadBadge name={it.name} />
                    </span>
                  }
                  announce={false}
                  onRetry={
                    it.status === "failed"
                      ? () => {
                          person();
                          // Retry leaves the row, so focus stays in it.
                          removers().find((r) => r.li.contains(document.activeElement))?.btn?.focus({ preventScroll: true });
                          dispatch({ type: "retry", id: it.id });
                        }
                      : undefined
                  }
                  onRemove={() => {
                    person();
                    running.current.get(it.id)?.abort();
                    running.current.delete(it.id);
                    const all = removers();
                    const at = all.findIndex((r) => r.li.contains(document.activeElement));
                    if (at >= 0) {
                      const next = all[at + 1] ?? all[at - 1];
                      if (next?.btn) next.btn.focus({ preventScroll: true });
                      else dropArea();
                    }
                    dispatch({ type: "remove", id: it.id });
                  }}
                />
              </RowShell>
            );
          })}
        </ul>
      )}

      <Fold key={drops} open={seats > 0} className="pointer-events-none">
        {/* The list above ends with 4px, which the first seat takes back: a seat stands exactly where its row will. */}
        <ul aria-hidden inert data-upload-seats="" className={cn("flex flex-col px-3 pb-1", rows.length > 0 && "-mt-1")}>
          {Array.from({ length: seats || lastSeats }, (_, i) => (
            <Seat key={i} />
          ))}
        </ul>
      </Fold>

      <Fold open={items.length > 0}>
        <div className="flex min-h-11 items-center gap-2 border-t px-4 py-1.5">
          <span aria-hidden className={cn("size-1.5 flex-none rounded-full", DOT[sum.tone])} />
          <span className="min-w-0 text-[12.5px] leading-4 text-muted-foreground tabular-nums">{sum.label}</span>
          <Button
            variant="ghost"
            size="xs"
            className="ml-auto flex-none"
            disabled={!clearable}
            onClick={(e) => {
              person();
              // Clear turns itself off, or goes with the list.
              if (e.currentTarget === document.activeElement) dropArea();
              dispatch({ type: "clear" });
            }}
          >
            Clear
          </Button>
        </div>
      </Fold>

      <span aria-live="polite" className="sr-only">
        {message}
      </span>
    </div>
  );
}

export default Uploader;
