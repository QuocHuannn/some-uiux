"use client";
/**
 * DiagramViewer: pan and zoom any SVG or element, inline or full screen. A toolbar with zoom, fit, 100%, full screen and
 * Copy SVG; Cmd/Ctrl + wheel, pinch and two fingers zoom around the pointer; drag pans; + - 0 1 and the arrows work while
 * the diagram has focus. Inline, a diagram is fitted to the column but never below `minZoom`, and the rest pans; a plain
 * wheel keeps scrolling the page. `renderer` draws a `source` into SVG on the client (Mermaid, Graphviz, a server) with
 * an AbortSignal, a drawing state and an error that keeps the source.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/some-uiux/button";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { cn } from "@/lib/some-uiux/utils";

export interface DiagramView {
  x: number;
  y: number;
  k: number;
}

export interface DiagramViewState {
  view: DiagramView;
  /** The view is the fitted one (it refits when the box resizes). */
  fitted: boolean;
}

export interface DiagramViewerProps {
  /** Any SVG or element. An SVG's size comes from its viewBox; an element is measured. */
  children?: ReactNode;
  /** SVG markup. Scripts, on* handlers and javascript: links are removed; sanitize untrusted markup first. */
  svg?: string;
  source?: string;
  renderer?: (source: string, signal: AbortSignal) => Promise<string | SVGElement>;
  label?: string;
  mode?: "inline" | "fill";
  maxHeight?: number;
  minZoom?: number;
  fullScreen?: boolean;
  copy?: boolean | ((svg: string) => void);
  defaultView?: DiagramViewState;
  onViewChange?: (state: DiagramViewState) => void;
  toolbarStart?: ReactNode;
  toolbar?: boolean;
  className?: string;
}

const PAD = 16;
const K_MIN = 0.1;
const K_MAX = 8;
const STEP = 1.25;
const EASE_MS = 180;

/** Parse markup, drop scripts, on* handlers and javascript: links, and return the root SVG (or null). */
export function sanitizeSvg(markup: string): SVGSVGElement | null {
  const doc = new DOMParser().parseFromString(markup, "image/svg+xml");
  const root = doc.querySelector("svg");
  if (!root || doc.querySelector("parsererror")) return null;
  root.querySelectorAll("script").forEach((n) => n.remove());
  for (const el of [root, ...root.querySelectorAll("*")]) {
    for (const a of [...el.attributes]) {
      const v = a.value.replace(/[\s\u0000-\u001f]/g, "").toLowerCase();
      if (a.name.toLowerCase().startsWith("on") || (/(^|:)href$/i.test(a.name) && v.startsWith("javascript:"))) el.removeAttribute(a.name);
    }
  }
  return document.importNode(root, true) as SVGSVGElement;
}

/** Give a root SVG with a viewBox and no size its viewBox size, so it measures like an image. */
function sizeFromViewBox(svg: SVGSVGElement) {
  const vb = svg.viewBox?.baseVal;
  if (!vb || !vb.width) return;
  if (!svg.getAttribute("width")) svg.setAttribute("width", String(vb.width));
  if (!svg.getAttribute("height")) svg.setAttribute("height", String(vb.height));
}

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4">
    {d}
  </svg>
);
const MINUS = icon(<path d="M3.5 8h9" />);
const PLUS = icon(<path d="M3.5 8h9M8 3.5v9" />);
const FIT = icon(
  <>
    <path d="M2.5 5.5v-2a1 1 0 0 1 1-1h2M10.5 2.5h2a1 1 0 0 1 1 1v2M13.5 10.5v2a1 1 0 0 1-1 1h-2M5.5 13.5h-2a1 1 0 0 1-1-1v-2" />
    <rect x="5.5" y="5.5" width="5" height="5" rx="1" />
  </>,
);
const EXPAND = icon(<path d="M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9" />);
const COPY = icon(
  <>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
    <path d="M10.5 3.5V3a1 1 0 0 0-1-1H3.5a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h.5" />
  </>,
);
const COPIED = icon(<path d="M3.5 8.5l3 3 6-7" />);
const CLOSE = icon(<path d="m4 4 8 8M12 4l-8 8" />);
const TOOL = "grid size-7 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 pointer-coarse:size-9";

function Tool({ name, hint, icon, onClick, disabled, buttonRef }: { name: string; hint: string; icon: ReactNode; onClick: () => void; disabled?: boolean; buttonRef?: Ref<HTMLButtonElement> }) {
  return (
    <Tooltip content={name} description={hint}>
      <button ref={buttonRef} type="button" aria-label={name} aria-keyshortcuts={hint.length <= 3 ? hint : undefined} disabled={disabled} onClick={onClick} className={TOOL}>
        {icon}
      </button>
    </Tooltip>
  );
}

interface SurfaceProps extends DiagramViewerProps {
  /** Full screen: always fill, no full-screen button, a close button instead. */
  onClose?: () => void;
  onOpenFull?: () => void;
  /** The node to show (shared with the full-screen copy by cloning). */
  node: Node | null;
  fullButtonRef?: Ref<HTMLButtonElement>;
  titleId?: string;
}

function Surface({ node, label = "Diagram", mode = "inline", maxHeight = 480, minZoom = 0.7, fullScreen = true, copy = true, defaultView, onViewChange, toolbarStart, toolbar = true, onClose, onOpenFull, fullButtonRef, children, titleId, className }: SurfaceProps) {
  const box = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [boxW, setBoxW] = useState(0);
  const [boxH, setBoxH] = useState(0);
  const [state, setState] = useState<DiagramViewState>(defaultView ?? { view: { x: PAD, y: PAD, k: 1 }, fitted: !defaultView });
  const stateRef = useRef(state);
  const anim = useRef(0);
  const [copied, setCopied] = useState(false);
  const [hasSvg, setHasSvg] = useState(false);
  const fill = mode === "fill";
  const onViewRef = useRef(onViewChange);
  // First of the layout effects: the refit below reads both.
  useLayoutEffect(() => {
    stateRef.current = state;
    onViewRef.current = onViewChange;
  });

  // Put the drawn node in the layer (svg markup or a renderer's result); children render through React instead.
  useLayoutEffect(() => {
    const el = layer.current;
    if (!el || !node) return;
    const copyOf = node.cloneNode(true);
    el.replaceChildren(copyOf);
    if (copyOf instanceof SVGSVGElement) sizeFromViewBox(copyOf);
    setHasSvg(copyOf instanceof SVGSVGElement);
    setSize({ w: el.offsetWidth, h: el.offsetHeight });
    setState((s) => (s.fitted ? s : { ...s, fitted: true }));
    return () => el.replaceChildren();
  }, [node]);

  // Measure the content (untransformed size) and the box.
  useLayoutEffect(() => {
    const el = layer.current;
    const b = box.current;
    if (!el || !b) return;
    const measure = () => {
      const first = el.firstElementChild;
      if (first instanceof SVGSVGElement) sizeFromViewBox(first);
      setHasSvg(!!el.querySelector("svg"));
      setSize({ w: el.offsetWidth, h: el.offsetHeight });
      setBoxW(b.clientWidth);
      setBoxH(b.clientHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(b);
    return () => ro.disconnect();
  }, []);

  const fitK = useCallback(
    (bw: number, bh: number) => {
      if (!size.w || !bw) return 1;
      const kw = (bw - 2 * PAD) / size.w;
      if (fill) return Math.min(1, kw, (bh - 2 * PAD) / size.h);
      return Math.max(Math.min(minZoom, 1), Math.min(1, kw));
    },
    [size, fill, minZoom],
  );

  const inlineH = Math.min(maxHeight, Math.round(size.h * fitK(boxW, 0) + 2 * PAD));
  const viewH = fill ? boxH : inlineH;

  const fitted = useCallback((): DiagramView => {
    const k = fitK(boxW, viewH);
    const cw = size.w * k;
    const ch = size.h * k;
    return { k, x: cw <= boxW - 2 * PAD ? (boxW - cw) / 2 : PAD, y: ch <= viewH - 2 * PAD ? (viewH - ch) / 2 : PAD };
  }, [fitK, boxW, viewH, size]);

  const set = useCallback((next: DiagramViewState) => {
    stateRef.current = next;
    setState(next);
    onViewRef.current?.(next);
  }, []);

  // Refit while the view is the fitted one (first render, resize).
  useLayoutEffect(() => {
    if (!state.fitted || !size.w || !boxW) return;
    const v = fitted();
    const cur = stateRef.current.view;
    if (v.k !== cur.k || v.x !== cur.x || v.y !== cur.y) set({ view: v, fitted: true });
  }, [state.fitted, fitted, size.w, boxW, set]);

  const animateTo = useCallback(
    (to: DiagramView, isFit = false) => {
      cancelAnimationFrame(anim.current);
      const from = stateRef.current.view;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        set({ view: to, fitted: isFit });
        return;
      }
      const t0 = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / EASE_MS);
        const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const v = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, k: from.k + (to.k - from.k) * e };
        if (p < 1) {
          stateRef.current = { view: v, fitted: false };
          setState(stateRef.current);
          anim.current = requestAnimationFrame(step);
        } else set({ view: to, fitted: isFit });
      };
      anim.current = requestAnimationFrame(step);
    },
    [set],
  );
  useEffect(() => () => cancelAnimationFrame(anim.current), []);

  const zoomBy = (f: number) => animateTo(zoomedAt(stateRef.current.view, stateRef.current.view.k * f, boxW / 2, viewH / 2));
  const fit = () => animateTo(fitted(), true);
  const actual = () => animateTo(zoomedAt(stateRef.current.view, 1, boxW / 2, viewH / 2));
  const panBy = (dx: number, dy: number) => {
    const v = stateRef.current.view;
    set({ view: { ...v, x: v.x + dx, y: v.y + dy }, fitted: false });
  };

  // Wheel: Cmd/Ctrl (and trackpad pinch) zooms around the pointer; Shift or sideways pans; plain wheel pans only in fill.
  useEffect(() => {
    const b = box.current;
    if (!b) return;
    const onWheel = (e: WheelEvent) => {
      const r = b.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        cancelAnimationFrame(anim.current);
        const v = stateRef.current.view;
        set({ view: zoomedAt(v, v.k * Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top), fitted: false });
        return;
      }
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!fill && !e.shiftKey && !sideways) return;
      e.preventDefault();
      cancelAnimationFrame(anim.current);
      const dx = e.shiftKey && !sideways ? e.deltaY : e.deltaX;
      const dy = e.shiftKey && !sideways ? 0 : e.deltaY;
      const v = stateRef.current.view;
      set({ view: { ...v, x: v.x - dx, y: v.y - (fill ? dy : 0) }, fitted: false });
    };
    b.addEventListener("wheel", onWheel, { passive: false });
    return () => b.removeEventListener("wheel", onWheel);
  }, [fill, set]);

  // Drag pans; two pointers pinch.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; k: number } | null>(null);
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    cancelAnimationFrame(anim.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, c] = [...pointers.current.values()];
      pinch.current = { d: Math.hypot(a.x - c.x, a.y - c.y), k: stateRef.current.view.k };
    }
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const pts = pointers.current;
    if (pts.size === 2 && pinch.current) {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [a, c] = [...pts.values()];
      const r = box.current!.getBoundingClientRect();
      const d = Math.hypot(a.x - c.x, a.y - c.y);
      set({ view: zoomedAt(stateRef.current.view, (pinch.current.k * d) / pinch.current.d, (a.x + c.x) / 2 - r.left, (a.y + c.y) / 2 - r.top), fitted: false });
      return;
    }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    panBy(e.clientX - prev.x, e.clientY - prev.y);
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key;
    if (k === "+" || k === "=") zoomBy(STEP);
    else if (k === "-" || k === "_") zoomBy(1 / STEP);
    else if (k === "0") fit();
    else if (k === "1") actual();
    else if (k === "ArrowLeft") panBy(40, 0);
    else if (k === "ArrowRight") panBy(-40, 0);
    else if (k === "ArrowUp") panBy(0, 40);
    else if (k === "ArrowDown") panBy(0, -40);
    else if (k === "Escape" && onClose) onClose();
    else if ((k === "f" || k === "F") && fullScreen && onOpenFull && !onClose) onOpenFull();
    else return;
    e.preventDefault();
  };

  const doCopy = async () => {
    const svg = layer.current?.querySelector("svg");
    if (!svg) return;
    const markup = new XMLSerializer().serializeToString(svg);
    if (typeof copy === "function") copy(markup);
    else await navigator.clipboard?.writeText(markup).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  const { x, y, k } = state.view;
  const pct = Math.round(k * 100);
  const overflows = !fill && size.w > 0 && (size.w * k > boxW - 2 * PAD + 0.5 || size.h * k > viewH - 2 * PAD + 0.5);

  return (
    <div className={cn("flex min-w-0 flex-col", fill && "h-full", className)}>
      {toolbar && (
        <div className="mb-2 flex min-h-8 items-center gap-2">
          {onClose && (
            <h2 id={titleId} className="min-w-0 truncate text-[14px] font-semibold">
              {label}
            </h2>
          )}
          {toolbarStart}
          <div role="toolbar" aria-label={`${label} view`} className="ml-auto flex items-center gap-0.5">
            <Tool name="Zoom out" hint="-" icon={MINUS} onClick={() => zoomBy(1 / STEP)} disabled={k <= K_MIN} />
            <span className="w-12 text-center text-[13px] text-muted-foreground tabular-nums" aria-hidden>
              {pct}%
            </span>
            <span className="sr-only" aria-live="polite">
              {`Zoom ${pct}%`}
            </span>
            <Tool name="Zoom in" hint="+" icon={PLUS} onClick={() => zoomBy(STEP)} disabled={k >= K_MAX} />
            <Tool name="Fit" hint="0" icon={FIT} onClick={fit} />
            {fullScreen && !onClose && onOpenFull && <Tool name="Full screen" hint="F" icon={EXPAND} onClick={onOpenFull} buttonRef={fullButtonRef} />}
            {copy !== false && hasSvg && <Tool name={copied ? "Copied" : "Copy SVG"} hint="SVG markup" icon={copied ? COPIED : COPY} onClick={doCopy} />}
            {onClose && <Tool name="Close" hint="Esc" icon={CLOSE} onClick={onClose} />}
          </div>
        </div>
      )}
      <div
        ref={box}
        role="img"
        aria-label={label}
        aria-roledescription="diagram"
        tabIndex={0}
        onKeyDown={onKey}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className={cn(
          "relative w-full cursor-grab touch-none overflow-hidden rounded-2xl border bg-card outline-none select-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing",
          fill ? "min-h-0 flex-1" : "",
        )}
        style={fill ? undefined : { height: size.w ? viewH : Math.min(maxHeight, 160) }}
      >
        <div ref={layer} className="absolute top-0 left-0 w-max origin-top-left [&>svg]:block" style={{ transform: `translate(${x}px, ${y}px) scale(${k})` }}>
          {node ? null : children}
        </div>
      </div>
      {overflows && !onClose && (
        <p className="mt-2 text-[12.5px] text-muted-foreground">
          Larger than the box: drag or Shift + scroll to see the rest
          {fullScreen && onOpenFull ? (
            <>
              , or{" "}
              <button type="button" onClick={onOpenFull} className="rounded font-medium text-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                open it full screen
              </button>
            </>
          ) : null}
          .
        </p>
      )}
    </div>
  );
}

function zoomedAt(from: DiagramView, k: number, px: number, py: number): DiagramView {
  const nk = Math.min(K_MAX, Math.max(K_MIN, k));
  return { k: nk, x: px - ((px - from.x) / from.k) * nk, y: py - ((py - from.y) / from.k) * nk };
}

const never = () => () => {};

export function DiagramViewer(props: DiagramViewerProps) {
  const { svg, source, renderer, fullScreen = true, children } = props;
  const [drawn, setDrawn] = useState<Node | null>(null);
  const [status, setStatus] = useState<{ kind: "idle" | "drawing" | "error"; message?: string }>({ kind: renderer && source !== undefined ? "drawing" : "idle" });
  const [attempt, setAttempt] = useState(0);
  const [full, setFull] = useState(false);
  const [shown, setShown] = useState(false);
  const fullBtn = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const titleId = useId();

  // Markup is parsed by the browser's DOMParser: the server, and the render that takes over its HTML, have no node yet.
  const inBrowser = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const markup = renderer ? undefined : svg;
  const parsed = useMemo(() => (inBrowser && markup !== undefined ? sanitizeSvg(markup) : null), [inBrowser, markup]);
  const node = markup !== undefined ? parsed : drawn;

  // Another source, renderer or try: drawing again, from this render on.
  const [asked, setAsked] = useState({ renderer, source, attempt });
  if (asked.renderer !== renderer || asked.source !== source || asked.attempt !== attempt) {
    setAsked({ renderer, source, attempt });
    if (renderer && source !== undefined) setStatus({ kind: "drawing" });
  }

  useEffect(() => {
    if (!renderer || source === undefined) return;
    const ctl = new AbortController();
    renderer(source, ctl.signal)
      .then((out) => {
        if (ctl.signal.aborted) return;
        const el = typeof out === "string" ? sanitizeSvg(out) : sanitizeSvg(new XMLSerializer().serializeToString(out));
        if (!el) throw new Error("The renderer did not return an SVG.");
        setDrawn(el);
        setStatus({ kind: "idle" });
      })
      // After then, so an answer that is not an SVG ends here too.
      .catch((err: unknown) => {
        if (ctl.signal.aborted) return;
        setStatus({ kind: "error", message: err instanceof Error ? err.message : String(err) });
      });
    return () => ctl.abort();
  }, [renderer, source, attempt]);

  // Full screen: fade in, trap Tab, give focus back to the button on close.
  useEffect(() => {
    if (!full) return;
    const raf = requestAnimationFrame(() => setShown(true));
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.querySelector<HTMLElement>('[role="img"]')?.focus();
    const btn = fullBtn.current;
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prev;
      setShown(false);
      btn?.focus();
    };
  }, [full]);

  const onDialogKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      setFull(false);
    }
    if (e.key !== "Tab" || !dialog.current) return;
    const f = [...dialog.current.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex="0"]')];
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  if (renderer && status.kind !== "idle" && !node) {
    return <Placeholder {...props} status={status} onRetry={() => setAttempt((a) => a + 1)} />;
  }
  if (renderer && status.kind === "error") return <Placeholder {...props} status={status} onRetry={() => setAttempt((a) => a + 1)} />;

  return (
    <>
      <Surface {...props} node={node} onOpenFull={fullScreen ? () => setFull(true) : undefined} fullButtonRef={fullBtn} />
      {full &&
        createPortal(
          <div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onKeyDown={onDialogKey}
            className={cn("fixed inset-0 z-[100] flex flex-col bg-background p-4 transition-opacity duration-[120ms] ease-out motion-reduce:transition-none sm:p-6", shown ? "opacity-100" : "opacity-0")}
          >
            <Surface {...props} mode="fill" node={node} titleId={titleId} onClose={() => setFull(false)} defaultView={undefined} className="h-full">
              {node ? null : children}
            </Surface>
          </div>,
          document.body,
        )}
    </>
  );
}

function Placeholder({ label = "Diagram", source, mode = "inline", maxHeight = 480, status, onRetry, className }: DiagramViewerProps & { status: { kind: string; message?: string }; onRetry: () => void }) {
  const fill = mode === "fill";
  return (
    <div className={cn("flex min-w-0 flex-col", fill && "h-full", className)}>
      <div className="mb-2 flex min-h-8 items-center justify-end gap-0.5 text-muted-foreground opacity-50" aria-hidden>
        <span className={TOOL}>{MINUS}</span>
        <span className="w-12 text-center text-[13px] tabular-nums">100%</span>
        <span className={TOOL}>{PLUS}</span>
        <span className={TOOL}>{FIT}</span>
        <span className={TOOL}>{EXPAND}</span>
      </div>
      {status.kind === "error" ? (
        <div role="alert" className="flex min-h-40 flex-col gap-2 rounded-2xl border border-red-500/40 bg-card p-4 text-[13px]" style={{ maxHeight: fill ? undefined : maxHeight }}>
          <p className="font-medium text-red-700 dark:text-red-400">{`${label} could not be drawn`}</p>
          <p className="text-muted-foreground">{status.message}</p>
          {source !== undefined && <pre dir="ltr" className="min-h-0 flex-1 overflow-auto rounded-lg bg-muted p-2.5 font-mono text-[12px] whitespace-pre-wrap">{source}</pre>}
          <Button size="sm" variant="secondary" onClick={onRetry} className="self-start">
            Try again
          </Button>
        </div>
      ) : (
        <div role="status" aria-label={label} className={cn("grid place-items-center rounded-2xl border bg-card text-[13px] text-muted-foreground", fill ? "min-h-0 flex-1" : "h-40")}>
          <span className="flex items-center gap-2">
            <svg viewBox="0 0 16 16" className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden>
              <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.6" />
              <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            Drawing the diagram
          </span>
        </div>
      )}
    </div>
  );
}

export default DiagramViewer;
