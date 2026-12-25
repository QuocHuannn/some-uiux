"use client";

/**
 * ImageStudio: a text-to-image card. The prompt sits on top with the model and the shape; under it a big canvas holds
 * the picked picture, with four variations in a strip next to Upscale, Remix and Save. Every image forms
 * on a field of dots: a soft wave wanders over neutral dots, which slowly tint toward the forming picture and grow
 * where it is dark, then blur away while the picture sharpens out of them. Upscale sweeps a band of dots across it.
 * Without onGenerate a built-in generator paints small seeded scenes in the theme's chart colours, so it works with
 * no backend and no image files.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import {
  drawField,
  drawSweep,
  resolveColor,
  sampleImage,
  simulateImageStudio,
  simulateUpscale,
  type DotSample,
  type ImageStudioAspect,
  type ImageStudioContext,
  type ImageStudioImage,
  type ImageStudioModel,
  type ImageStudioRequest,
  type RGB,
} from "./image-studio-canvas";

export { simulateImageStudio, simulateUpscale } from "./image-studio-canvas";
export type { ImageStudioAspect, ImageStudioContext, ImageStudioImage, ImageStudioModel, ImageStudioRequest } from "./image-studio-canvas";

export const IMAGE_STUDIO_MODELS: ImageStudioModel[] = [
  { id: "render-2", name: "Render 2" },
  { id: "render-2-fast", name: "Render 2 Fast" },
  { id: "sketchbook", name: "Sketchbook" },
];

export const IMAGE_STUDIO_ASPECTS: ImageStudioAspect[] = [
  { id: "square", label: "1:1", width: 1024, height: 1024 },
  { id: "portrait", label: "3:4", width: 864, height: 1152 },
  { id: "wide", label: "3:2", width: 1344, height: 896 },
];

export interface ImageStudioProps {
  prompt?: string;
  defaultPrompt?: string;
  onPromptChange?: (prompt: string) => void;
  models?: ImageStudioModel[];
  model?: string;
  defaultModel?: string;
  onModelChange?: (id: string) => void;
  aspects?: ImageStudioAspect[];
  aspect?: string;
  defaultAspect?: string;
  onAspectChange?: (id: string) => void;
  /**
   * Makes one image; called four times in parallel per batch (Generate, Remix, and Try again for one). Report
   * progress (0 to 1) and, as soon as you have one, a preview URL the dots take their colours from. Throw to fail
   * that variation. Without it only the sample generates, with the built-in drawing generator.
   */
  onGenerate?: (request: ImageStudioRequest, context: ImageStudioContext) => Promise<ImageStudioImage>;
  /** Called by Upscale with the picture currently shown; resolve with the larger one. Default: the built-in one (twice the size). */
  onUpscale?: (image: ImageStudioImage, context: ImageStudioContext) => Promise<ImageStudioImage>;
  /** Your own save handler. Without it the card downloads image.src as a PNG named after the prompt, the variation and the size. */
  onDownload?: (image: ImageStudioImage) => void;
  /** Reports the picture being shown whenever it changes; null while a new batch starts. */
  onSelect?: (image: ImageStudioImage | null) => void;
  /** Prompt ideas shown before the first batch. */
  suggestions?: string[];
  /** One batch once the card is first in view, unless it was touched before. Default: true for the sample. */
  autoGenerate?: boolean;
  placeholder?: string;
  className?: string;
}

type SlotStatus = "generating" | "done" | "failed" | "stopped";
interface Slot {
  status: SlotStatus;
  preview?: string;
  image?: ImageStudioImage;
  error?: string;
  upscaled?: boolean;
  /** How many times this variation was asked for. */
  attempt?: number;
}
interface Batch {
  key: number;
  prompt: string;
  model: ImageStudioModel;
  aspect: ImageStudioAspect;
  variationOf?: ImageStudioImage;
  slots: Slot[];
  /** Started by the card itself (autoGenerate): not announced, and finished at once by an early press. */
  auto: boolean;
}

const COUNT = 4;
const DEFAULT_SUGGESTIONS = [
  "Striped hot-air balloons over a patchwork of farm fields, flat colours, paper-cut style",
  "One balloon close enough to see its basket, two more far off above the hedges",
  "A balloon festival seen from above the fields, bold gores, soft noon light",
];

const g = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Sparkles = () => (
  <svg {...g} className="size-3.5">
    <path d="M7 2.5c.4 2.4 1.1 3.1 3.5 3.5-2.4.4-3.1 1.1-3.5 3.5-.4-2.4-1.1-3.1-3.5-3.5 2.4-.4 3.1-1.1 3.5-3.5Z" />
    <path d="M12 9.5c.2 1 .5 1.3 1.5 1.5-1 .2-1.3.5-1.5 1.5-.2-1-.5-1.3-1.5-1.5 1-.2 1.3-.5 1.5-1.5Z" />
  </svg>
);
const StopIcon = () => (
  <svg {...g} className="size-3">
    <rect x="4" y="4" width="8" height="8" rx="1.5" fill="currentColor" stroke="none" />
  </svg>
);
const Grow = () => (
  <svg {...g} className="size-3.5">
    <path d="M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9" />
  </svg>
);
const Shuffle = () => (
  <svg {...g} className="size-3.5">
    <path d="M2.5 4.5h2.2c1.4 0 2.2.6 3 1.8l1.6 2.4c.8 1.2 1.6 1.8 3 1.8h1.2M2.5 11.5h2.2c1.1 0 1.8-.4 2.4-1.1M9.4 5.6c.6-.7 1.3-1.1 2.4-1.1h1.2M12 2.8l1.7 1.7L12 6.2M12 9.8l1.7 1.7-1.7 1.7" />
  </svg>
);
const Save = () => (
  <svg {...g} className="size-3.5">
    <path d="M8 2.5v8M4.8 7.5 8 10.7l3.2-3.2M3 13.5h10" />
  </svg>
);
const Check = () => (
  <svg {...g} strokeWidth={1.8} className="size-3.5">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const Alert = () => (
  <svg {...g} className="size-3.5">
    <circle cx="8" cy="8" r="6" />
    <path d="M8 5v3.4M8 10.8v.1" />
  </svg>
);
const Again = () => (
  <svg {...g} className="size-3.5">
    <path d="M3 8a5 5 0 1 0 1.5-3.6M3 2.5v2.2h2.2" />
  </svg>
);
const Shape = ({ a }: { a: ImageStudioAspect }) => {
  const k = 9 / Math.max(a.width, a.height);
  const w = a.width * k;
  const h = a.height * k;
  return (
    <svg {...g} className="size-3.5">
      <rect x={8 - w / 2} y={8 - h / 2} width={w} height={h} rx="1.4" />
    </svg>
  );
};

function useReduced() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read after mount so the server render matches
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** A row of chips that act as one radio group: arrows, Home and End move and choose. */
function ChipGroup<T extends { id: string }>({ label, items, value, onChange, render, disabled }: { label: string; items: T[]; value: string; onChange: (id: string) => void; render: (item: T, on: boolean) => ReactNode; disabled?: boolean }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const at = Math.max(0, items.findIndex((x) => x.id === value));
  const move = (i: number) => {
    const n = (i + items.length) % items.length;
    onChange(items[n].id);
    refs.current[n]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} aria-disabled={disabled || undefined} className="flex flex-wrap items-center gap-1">
      {items.map((item, i) => (
        <button
          key={item.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={i === at}
          tabIndex={i === at ? 0 : -1}
          onClick={() => !disabled && onChange(item.id)}
          onKeyDown={(e) => {
            if (disabled) return;
            if (e.key === "ArrowRight" || e.key === "ArrowDown") move(at + 1);
            else if (e.key === "ArrowLeft" || e.key === "ArrowUp") move(at - 1);
            else if (e.key === "Home") move(0);
            else if (e.key === "End") move(items.length - 1);
            else return;
            e.preventDefault();
          }}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-lg px-2 text-[12.5px] transition-[background-color,color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out)",
            i === at
              ? "bg-card text-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_16%,transparent),0_1px_1px_rgb(0_0_0/0.05)]"
              : "text-muted-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] hover:text-foreground",
            disabled && "cursor-not-allowed opacity-60",
            focusRing,
          )}
        >
          {render(item, i === at)}
        </button>
      ))}
    </div>
  );
}

/**
 * Saves a picture under `name`. data: and blob: URLs and same-origin files download directly; a cross-origin URL
 * ignores the download attribute and would navigate the page away, so it is fetched into a blob first (the object URL
 * is revoked right after), and opened in a new tab if the host does not allow that.
 */
async function saveFile(src: string, name: string) {
  const click = (href: string) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = name;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
  const local = /^(data|blob):/.test(src) || new URL(src, location.href).origin === location.origin;
  if (local) return click(src);
  try {
    const res = await fetch(src, { mode: "cors" });
    if (!res.ok) throw new Error(String(res.status));
    const url = URL.createObjectURL(await res.blob());
    click(url);
    setTimeout(() => URL.revokeObjectURL(url), 0);
  } catch {
    window.open(src, "_blank", "noopener");
  }
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .split("-")
    .slice(0, 6)
    .join("-") || "image";

const NO_MODEL: ImageStudioModel = { id: "", name: "" };

/** A text-to-image card: prompt, one canvas where images form on a field of dots, four variations, upscale, vary, download. */
export function ImageStudio(props: ImageStudioProps) {
  // The sample models and ideas show when none of them is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { prompt: undefined, defaultPrompt: DEFAULT_SUGGESTIONS[0], models: IMAGE_STUDIO_MODELS, suggestions: DEFAULT_SUGGESTIONS });
  return <ImageStudioView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function ImageStudioView({ data, sample }: { data: ImageStudioProps; sample: boolean }) {
  const {
    prompt: promptProp,
    defaultPrompt = "",
    onPromptChange,
    models = NONE,
    model: modelProp,
    defaultModel,
    onModelChange,
    aspects = IMAGE_STUDIO_ASPECTS,
    aspect: aspectProp,
    defaultAspect,
    onAspectChange,
    onGenerate,
    onUpscale,
    onDownload,
    onSelect,
    suggestions = NONE,
    autoGenerate,
    placeholder = "Describe the picture you want",
    className,
  } = data;
  const [ownPrompt, setOwnPrompt] = useState(defaultPrompt);
  const prompt = promptProp ?? ownPrompt;
  const setPrompt = (v: string) => {
    if (promptProp === undefined) setOwnPrompt(v);
    onPromptChange?.(v);
  };
  const [ownModel, setOwnModel] = useState(defaultModel ?? models[0]?.id ?? "");
  const modelId = modelProp ?? ownModel;
  const model = models.find((m) => m.id === modelId) ?? models[0] ?? NO_MODEL;
  const [ownAspect, setOwnAspect] = useState(defaultAspect ?? aspects[0]?.id ?? "");
  const aspectId = aspectProp ?? ownAspect;
  const aspect = aspects.find((a) => a.id === aspectId) ?? aspects[0];
  const simulated = !onGenerate;
  // Pictures come from onGenerate, or from the drawing generator of the sample.
  const canGenerate = sample || !!onGenerate;
  const auto = canGenerate && (autoGenerate ?? simulated);
  const reduced = useReduced();

  const [batch, setBatch] = useState<Batch | null>(null);
  const [selected, setSelected] = useState(0);
  const [percent, setPercent] = useState(0);
  const [upscaling, setUpscaling] = useState<{ index: number } | null>(null);
  const [saved, setSaved] = useState(false);
  const [said, setSaid] = useState("");
  const [loads, setLoads] = useState(0);

  const rootRef = useRef<HTMLElement>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const mainRef = useRef<HTMLCanvasElement>(null);
  const thumbRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const thumbButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const progress = useRef<number[]>(Array(COUNT).fill(0));
  const sweep = useRef(0);
  const ctrls = useRef<(AbortController | null)[]>([]);
  const upCtrl = useRef<AbortController | null>(null);
  const keyRef = useRef(0);
  const touched = useRef(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const neutral = useRef<RGB>([150, 150, 150]);
  const images = useRef(new Map<string, { img: HTMLImageElement; samples: Map<string, DotSample | null> }>());
  // The async generators read these to tell whose progress they report.
  const live = useRef({ batch, selected, reduced });
  useLayoutEffect(() => {
    live.current = { batch, selected, reduced };
  });
  const labelId = useId();

  useEffect(
    () => () => {
      ctrls.current.forEach((c) => c?.abort());
      upCtrl.current?.abort();
      clearTimeout(savedTimer.current);
    },
    [],
  );

  const slots = batch?.slots ?? [];
  const slot: Slot | undefined = slots[selected];
  const generating = slots.some((s) => s.status === "generating");
  const shown = batch?.aspect ?? aspect;
  const shownImage = slot?.status === "done" ? slot.image : undefined;

  /* ── Images and their dot samples ── */
  const imageFor = (src: string | undefined) => {
    if (!src) return null;
    let entry = images.current.get(src);
    if (!entry) {
      const img = new Image();
      if (!src.startsWith("data:")) img.crossOrigin = "anonymous";
      img.decoding = "async";
      img.onload = () => setLoads((n) => n + 1);
      img.src = src;
      entry = { img, samples: new Map() };
      images.current.set(src, entry);
    }
    return entry.img.complete && entry.img.naturalWidth ? entry : null;
  };
  const sampleFor = (src: string | undefined, cols: number, rows: number) => {
    const entry = src ? imageFor(src) : null;
    if (!entry) return null;
    const key = `${cols}x${rows}`;
    if (!entry.samples.has(key)) entry.samples.set(key, sampleImage(entry.img, cols, rows));
    return entry.samples.get(key) ?? null;
  };

  /* ── Drawing ── */
  const fit = (c: HTMLCanvasElement) => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    return { w, h, dpr };
  };
  const paint = (time: number) => {
    const { batch: b, selected: sel, reduced: red } = live.current;
    const all = b?.slots ?? [];
    const draw = (c: HTMLCanvasElement | null | undefined, s: Slot | undefined, i: number, cell: number) => {
      const ctx = c?.getContext("2d");
      if (!c || !ctx) return;
      const { w, h, dpr } = fit(c);
      if (!w || !h) return;
      const src = s?.image?.src ?? s?.preview;
      const cols = Math.ceil(w / cell);
      const rows = Math.ceil(h / cell);
      const sample = s ? sampleFor(src, Math.min(cols, 96), Math.min(rows, 96)) : null;
      const img = src ? (imageFor(src)?.img ?? null) : null;
      const p = !s ? 0 : s.status === "done" ? 1 : s.status === "failed" ? 0 : progress.current[i];
      drawField(ctx, { width: w, height: h, dpr, cell, progress: p, time: red ? 0 : time / 1000, neutral: neutral.current, sample: s?.status === "failed" ? null : sample, image: img, reduced: red });
    };
    const up = upscaling;
    if (up && b && up.index === sel && !red) {
      const c = mainRef.current;
      const ctx = c?.getContext("2d");
      const s = all[sel];
      const src = s?.image?.src;
      if (c && ctx && src) {
        const { w, h, dpr } = fit(c);
        drawSweep(ctx, { width: w, height: h, dpr, cell: 7, neutral: neutral.current, sample: sampleFor(src, Math.min(Math.ceil(w / 7), 96), Math.min(Math.ceil(h / 7), 96)), image: imageFor(src)?.img ?? null, at: sweep.current });
      }
    } else draw(mainRef.current, all[sel], sel, 7);
    for (let i = 0; i < COUNT; i++) draw(thumbRefs.current[i], all[i], i, 4);
  };

  // Theme: the neutral dot colour follows the text colour; a theme switch redraws.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const read = () => {
      neutral.current = resolveColor("var(--muted-foreground)", root);
      setLoads((n) => n + 1);
    };
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    const mq = matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", read);
    return () => {
      mo.disconnect();
      mq.removeEventListener("change", read);
    };
  }, []);

  // One frame loop while something forms or sweeps, on screen and in a visible tab; otherwise one still frame.
  const active = generating || upscaling !== null;
  useEffect(() => {
    const root = rootRef.current;
    if (!active || !root) {
      paint(0);
      return;
    }
    let raf = 0;
    let visible = true;
    const t0 = performance.now();
    const tick = (now: number) => {
      paint(now - t0);
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      if (visible && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      start();
    });
    io.observe(root);
    const vis = () => start();
    document.addEventListener("visibilitychange", vis);
    start();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- paint reads everything it needs from refs
  }, [active, batch, selected, upscaling, loads, reduced]);
  // A resize redraws the still frame at the new size.
  useEffect(() => {
    const c = mainRef.current;
    if (!c) return;
    const ro = new ResizeObserver(() => setLoads((n) => n + 1));
    ro.observe(c);
    return () => ro.disconnect();
  }, []);

  /* ── Generating ── */
  const patch = (key: number, i: number, change: Partial<Slot>) =>
    setBatch((b) => (b && b.key === key ? { ...b, slots: b.slots.map((s, j) => (j === i ? { ...s, ...change } : s)) } : b));

  const say = (text: string, b: { auto: boolean } | null | undefined) => {
    if (!b?.auto) setSaid(text);
  };

  const runSlot = (b: Batch, i: number, attempt = 1) => {
    ctrls.current[i]?.abort();
    const ctrl = new AbortController();
    ctrls.current[i] = ctrl;
    progress.current[i] = 0;
    const request: ImageStudioRequest = { prompt: b.prompt, model: b.model, aspect: b.aspect, index: i, variationOf: b.variationOf, attempt };
    const gen = onGenerate ?? simulateImageStudio;
    gen(request, {
      signal: ctrl.signal,
      onProgress: (p, preview) => {
        if (ctrl.signal.aborted) return;
        progress.current[i] = Math.min(1, Math.max(0, p));
        if (preview) patch(b.key, i, { preview });
        if (live.current.selected === i && live.current.batch?.key === b.key) setPercent(Math.floor(progress.current[i] * 100));
      },
    })
      .then((image) => {
        if (ctrl.signal.aborted) return;
        ctrls.current[i] = null;
        progress.current[i] = 1;
        patch(b.key, i, { status: "done", image });
        const cur = live.current.batch;
        const left = cur?.slots.filter((s, j) => j !== i && s.status === "generating").length ?? 0;
        say(left ? `Variation ${i + 1} is ready` : `Variation ${i + 1} is ready. The batch is done${simulated ? ", simulated" : ""}.`, b);
      })
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return;
        ctrls.current[i] = null;
        const message = err instanceof Error ? err.message : String(err);
        patch(b.key, i, { status: "failed", error: message });
        say(`Variation ${i + 1} failed: ${message}`, b);
      });
  };

  const generate = (from?: ImageStudioImage, isAuto = false) => {
    if (!canGenerate || !aspect) return;
    const text = prompt.trim();
    if (!text && !from) {
      promptRef.current?.focus();
      setSaid("Write a prompt first");
      return;
    }
    ctrls.current.forEach((c) => c?.abort());
    upCtrl.current?.abort();
    setUpscaling(null);
    // The old batch's pictures and their dot samples are no longer drawn.
    images.current.clear();
    const b: Batch = {
      key: ++keyRef.current,
      prompt: from ? batch?.prompt ?? text : text,
      model,
      aspect: from && batch ? batch.aspect : aspect,
      variationOf: from,
      slots: Array.from({ length: COUNT }, () => ({ status: "generating" as const })),
      auto: isAuto,
    };
    progress.current = Array(COUNT).fill(0);
    setBatch(b);
    setSelected(0);
    setPercent(0);
    onSelect?.(null);
    say(from ? "Remixing the picked image into four new ones" : `Generating four images${simulated ? " with the sample generator" : ""}`, b);
    for (let i = 0; i < COUNT; i++) runSlot(b, i);
  };

  const stop = () => {
    const b = batch;
    if (!b) return;
    ctrls.current.forEach((c) => c?.abort());
    ctrls.current = [];
    setBatch({ ...b, slots: b.slots.map((s) => (s.status === "generating" ? { ...s, status: "stopped" } : s)) });
    setSaid("Stopped. Finished images are kept.");
  };

  const retry = (i: number) => {
    const b = batch;
    if (!b) return;
    patch(b.key, i, { status: "generating", error: undefined });
    setPercent(0);
    say(`Trying variation ${i + 1} again`, { auto: false });
    runSlot({ ...b, auto: false }, i, (b.slots[i]?.attempt ?? 1) + 1);
    patch(b.key, i, { attempt: (b.slots[i]?.attempt ?? 1) + 1 });
  };

  /** An early press during the card's own first batch finishes it at once (built-in generator only). */
  const finishNow = () => {
    const b = live.current.batch;
    if (!b?.auto || !simulated) return;
    ctrls.current.forEach((c) => c?.abort());
    ctrls.current = [];
    setBatch({
      ...b,
      auto: false,
      slots: b.slots.map((s, i) =>
        s.status !== "generating" ? s : s.preview ? { ...s, status: "done", image: { id: `${b.key}-${i}`, src: s.preview, alt: b.prompt, width: b.aspect.width, height: b.aspect.height } } : { ...s, status: "stopped" },
      ),
    });
  };
  const touch = () => {
    touched.current = true;
    finishNow();
  };

  // The first batch, once the card is in view.
  useEffect(() => {
    const root = rootRef.current;
    if (!auto || !root) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || touched.current || live.current.batch) return;
        io.disconnect();
        generate(undefined, true);
      },
      { threshold: 0.35 },
    );
    io.observe(root);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per mount
  }, [auto]);

  // Tell the host which image is on the canvas.
  const shownId = shownImage ? `${shownImage.id}:${shownImage.width}` : "";
  useEffect(() => {
    if (shownImage) onSelect?.(shownImage);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reports only when the shown image changes
  }, [shownId]);

  const pick = (i: number) => {
    setSelected(i);
    setPercent(Math.floor((progress.current[i] ?? 0) * 100));
  };

  const upscale = () => {
    const b = batch;
    const s = slot;
    if (!b || !s?.image || s.status !== "done" || s.upscaled || upscaling) return;
    const i = selected;
    upCtrl.current?.abort();
    const ctrl = new AbortController();
    upCtrl.current = ctrl;
    sweep.current = 0;
    setUpscaling({ index: i });
    setSaid("Upscaling");
    (onUpscale ?? simulateUpscale)(s.image, {
      signal: ctrl.signal,
      onProgress: (p) => {
        sweep.current = Math.min(1, Math.max(0, p));
      },
    })
      .then((image) => {
        if (ctrl.signal.aborted) return;
        patch(b.key, i, { image, upscaled: true });
        setUpscaling(null);
        setSaid(`Upscaled to ${image.width} × ${image.height}`);
      })
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return;
        setUpscaling(null);
        setSaid(`Upscale failed: ${err instanceof Error ? err.message : String(err)}`);
      });
  };

  const download = () => {
    const img = shownImage;
    if (!img) return;
    const name = `${slug(batch?.prompt ?? "image")}-${selected + 1}-${img.width}x${img.height}.png`;
    if (onDownload) onDownload(img);
    else void saveFile(img.src, name);
    setSaved(true);
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaved(false), 1600);
    setSaid(onDownload ? "Downloading" : `Saved ${name}`);
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key === "Escape" && generating && !e.defaultPrevented) {
      e.preventDefault();
      stop();
    }
  };

  // Labels and state words.
  const stateOf = (s: Slot | undefined, i: number) =>
    !s ? "empty" : s.status === "generating" ? (i === selected ? `generating, ${percent}%` : "generating") : s.status === "done" ? "ready" : s.status === "failed" ? "failed" : "stopped";
  const canvasLabel = !batch ? "No image yet" : slot?.status === "done" ? (slot.image?.alt ?? batch.prompt) : `Variation ${selected + 1}, ${stateOf(slot, selected)}`;
  const size = shownImage ? `${shownImage.width} × ${shownImage.height}` : `${shown.width} × ${shown.height}`;
  const ratio = shown.width / shown.height;
  const actionBtn = "@max-[30rem]:[&>span:last-child]:sr-only @max-[30rem]:px-2";
  const isUp = upscaling?.index === selected;

  return (
    <section
      ref={rootRef}
      aria-labelledby={labelId}
      aria-busy={generating || undefined}
      onKeyDown={onKeyDown}
      onPointerDownCapture={touch}
      onKeyDownCapture={touch}
      onFocusCapture={touch}
      className={cn(
        "@container flex w-full max-w-[38rem] flex-col gap-3 rounded-2xl border border-border bg-card p-3 text-card-foreground",
        "shadow-[0_1px_2px_rgb(0_0_0/0.04),inset_0_1px_0_color-mix(in_srgb,white_4%,transparent)]",
        className,
      )}
    >
      <h3 id={labelId} className="sr-only">
        Image studio
      </h3>

      {/* Prompt, model, shape and Generate. */}
      <div className="rounded-xl bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))] p-2 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_8%,transparent)]">
        <textarea
          ref={promptRef}
          rows={2}
          value={prompt}
          placeholder={placeholder}
          aria-label="Prompt"
          aria-keyshortcuts="Meta+Enter Control+Enter"
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) {
              e.preventDefault();
              generate();
            }
          }}
          className="block w-full resize-none rounded-md bg-transparent px-1.5 py-1 text-[13.5px] leading-5 text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
        />
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5">
          {models.length > 0 && <ChipGroup
            label="Model"
            items={models}
            value={model?.id ?? ""}
            onChange={(id) => {
              if (modelProp === undefined) setOwnModel(id);
              onModelChange?.(id);
            }}
            render={(m) => m.name}
          />}
          {models.length > 0 && <span aria-hidden="true" className="hidden h-4 w-px bg-[color-mix(in_srgb,var(--foreground)_12%,transparent)] @lg:block" />}
          <ChipGroup
            label="Shape"
            items={aspects}
            value={aspect?.id ?? ""}
            onChange={(id) => {
              if (aspectProp === undefined) setOwnAspect(id);
              onAspectChange?.(id);
            }}
            render={(a) => (
              <>
                <Shape a={a} />
                <span>{a.label}</span>
              </>
            )}
          />
          {canGenerate && <Button
            size="sm"
            variant={generating ? "secondary" : "primary"}
            icon={generating ? <StopIcon /> : <Sparkles />}
            onClick={() => (generating ? stop() : generate())}
            aria-keyshortcuts={generating ? "Escape" : undefined}
            className="ml-auto min-w-[6.5rem]"
          >
            {generating ? "Stop" : "Generate"}
          </Button>}
        </div>
      </div>

      {/* The canvas. */}
      <div className="flex justify-center">
        <div
          className="relative max-w-full overflow-hidden rounded-xl bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_7%,transparent)] transition-[aspect-ratio,height] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none"
          style={{ aspectRatio: `${shown.width} / ${shown.height}`, height: `min(26rem, calc((100cqw - 1.5rem) / ${ratio}))` }}
        >
          <div role="img" aria-label={canvasLabel} className="absolute inset-0">
            <canvas ref={mainRef} aria-hidden="true" className="absolute inset-0 size-full" />
            {shownImage && !isUp && (
              // eslint-disable-next-line @next/next/no-img-element -- generated images are data or remote URLs, not static assets
              <img key={shownImage.id} src={shownImage.src} alt="" className="absolute inset-0 size-full object-cover motion-safe:animate-[su-image-studio-in_200ms_var(--su-ease-out)_both]" />
            )}
          </div>
          <span className="pointer-events-none absolute top-2 left-2 rounded-md bg-[color-mix(in_srgb,var(--card)_82%,transparent)] px-1.5 py-0.5 font-mono text-[11px] text-foreground/80 tabular-nums backdrop-blur-sm">
            {size}
          </span>
          {slot?.status === "generating" && (
            <span className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--card)_86%,transparent)] px-2 py-1 text-[12px] text-foreground backdrop-blur-sm">
              <Spinner label="" className="size-3" />
              Generating
              <span className="w-[3ch] text-right font-mono text-[11px] tabular-nums text-muted-foreground">{percent}%</span>
            </span>
          )}
          {isUp && (
            <span className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--card)_86%,transparent)] px-2 py-1 text-[12px] text-foreground backdrop-blur-sm">
              <Spinner label="" className="size-3" />
              Upscaling
            </span>
          )}
          {(slot?.status === "failed" || slot?.status === "stopped") && (
            <div className="absolute inset-0 grid place-items-center p-4">
              <div className="flex max-w-[18rem] flex-col items-center gap-2 rounded-xl bg-[color-mix(in_srgb,var(--card)_90%,transparent)] px-4 py-3 text-center backdrop-blur-sm">
                <p className={cn("flex items-center gap-1.5 text-[13px] font-medium", slot.status === "failed" ? "text-red-700 dark:text-red-300" : "text-foreground")}>
                  {slot.status === "failed" ? <Alert /> : <StopIcon />}
                  {slot.status === "failed" ? "Failed" : "Stopped"}
                </p>
                {slot.error && <p className="text-[12.5px] text-muted-foreground [overflow-wrap:anywhere]">{slot.error}</p>}
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Again />}
                  onClick={() => {
                    // The panel leaves as the retry starts: the variation's own button keeps focus.
                    thumbButtons.current[selected]?.focus({ preventScroll: true });
                    retry(selected);
                  }}
                >
                  Try again
                </Button>
              </div>
            </div>
          )}
          {!batch && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4">
              <p className="text-[12.5px] text-muted-foreground">{suggestions.length ? "Start from a prompt, or try one of these:" : "Start from a prompt."}</p>
              <div className="flex max-w-full flex-col items-stretch gap-1.5">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setPrompt(s);
                      promptRef.current?.focus();
                    }}
                    className={cn(
                      "max-w-[26rem] truncate rounded-full bg-card px-3 py-1 text-left text-[12.5px] text-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent)] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted",
                      focusRing,
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Variations and actions. */}
      {batch && (
        <div className="flex items-center gap-2">
          <div role="radiogroup" aria-label="Variations" className="flex gap-1.5">
            {slots.map((s, i) => (
              <button
                key={i}
                ref={(el) => {
                  thumbButtons.current[i] = el;
                }}
                type="button"
                role="radio"
                aria-checked={i === selected}
                aria-label={`Variation ${i + 1}, ${stateOf(s, i)}`}
                tabIndex={i === selected ? 0 : -1}
                onClick={() => pick(i)}
                onKeyDown={(e) => {
                  const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? i + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? COUNT - 1 : null;
                  if (to === null) return;
                  e.preventDefault();
                  const n = (to + COUNT) % COUNT;
                  pick(n);
                  thumbButtons.current[n]?.focus();
                }}
                className={cn(
                  "relative size-11 shrink-0 overflow-hidden rounded-lg bg-[color-mix(in_srgb,var(--foreground)_5%,var(--card))] transition-shadow duration-(--su-dur-fast) ease-(--su-ease-out) @md:size-12",
                  i === selected ? "shadow-[0_0_0_2px_var(--card),0_0_0_3.5px_var(--primary)]" : "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent)]",
                  focusRing,
                )}
              >
                <canvas
                  ref={(el) => {
                    thumbRefs.current[i] = el;
                  }}
                  aria-hidden="true"
                  className="absolute inset-0 size-full"
                />
                {s.status === "done" && s.image && (
                  // eslint-disable-next-line @next/next/no-img-element -- generated images are data or remote URLs
                  <img src={s.image.src} alt="" className="absolute inset-0 size-full object-cover" />
                )}
                {(s.status === "failed" || s.status === "stopped") && (
                  <span aria-hidden="true" className={cn("absolute inset-0 grid place-items-center bg-[color-mix(in_srgb,var(--card)_55%,transparent)]", s.status === "failed" ? "text-red-600 dark:text-red-400" : "text-foreground/70")}>
                    {s.status === "failed" ? <Alert /> : <StopIcon />}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              icon={isUp ? <Spinner label="" className="size-3.5" /> : slot?.upscaled ? <Check /> : <Grow />}
              aria-disabled={!shownImage || Boolean(slot?.upscaled) || upscaling !== null || undefined}
              onClick={upscale}
              className={cn(actionBtn, "aria-disabled:cursor-not-allowed aria-disabled:opacity-50")}
            >
              Upscale
              {slot?.upscaled && <span className="sr-only"> (done)</span>}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon={<Shuffle />}
              aria-disabled={!shownImage || generating || undefined}
              onClick={() => shownImage && !generating && generate(shownImage)}
              className={cn(actionBtn, "aria-disabled:cursor-not-allowed aria-disabled:opacity-50")}
            >
              Remix
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon={saved ? <Check /> : <Save />}
              aria-disabled={!shownImage || isUp || undefined}
              onClick={() => shownImage && !isUp && download()}
              className={cn(actionBtn, "aria-disabled:cursor-not-allowed aria-disabled:opacity-50")}
            >
              Save
            </Button>
          </div>
        </div>
      )}
      <span aria-live="polite" className="sr-only">
        {said}
      </span>
    </section>
  );
}

export default ImageStudio;
