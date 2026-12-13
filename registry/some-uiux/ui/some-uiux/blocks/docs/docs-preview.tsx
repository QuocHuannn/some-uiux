"use client";
/** @registry name="docs-preview" type="block" title="Docs preview" description="Preview / Code card with a toolbar: phone, tablet and full widths, zoom, a preview-only theme, an optional in-context stage (e.g. behind a sample hero), Replay and Full screen, plus a named-example heading with a badge slot." */
/**
 * Docs preview card: Preview / Code tabs and a toolbar (viewport width, zoom, preview-only theme,
 * Replay, Fullscreen, Open in a new tab). The live preview renders inline on a dotted canvas; picking a phone or
 * tablet width or the other theme loads it in an iframe from `frame`, so media queries and the theme really apply.
 *
 * Keyboard: with focus on the card (its toolbar, or the card itself in full screen, never inside the demo or a
 * text field) F toggles full screen, R replays and T switches the preview theme; the tooltips show the keys. Escape
 * leaves full screen, also from inside a framed preview: the framed page posts `{ type: "su-frame-key", key: "Escape" }`.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn, writeClipboard } from "@/lib/some-uiux/utils";
import { CodeBlock } from "../../code-block/code-block";
import { SegmentedControl } from "../../segmented-control";
import { Tooltip, TooltipGroup } from "../../tooltip";
import { demoHeightCss, fitScale, frameHeight, parseViewport, VIEWPORT_KEY, VIEWPORT_WIDTH, type PreviewViewport } from "./docs-utils";

export type PreviewTheme = "light" | "dark";

export interface DocsPreviewFrameOptions {
  viewport: PreviewViewport;
  theme: PreviewTheme;
  /** The `value` of the stage the preview is shown in, when the reader turned it on. */
  stage?: string;
}

/**
 * Another way to show the live preview, in context: e.g. a background behind a sample hero. The toolbar gets a toggle
 * for it; on, the preview renders `render(preview)` full-bleed (no inner padding), and a framed view (another width
 * or theme) asks `frame` for the same stage.
 */
export interface DocsPreviewStage {
  /** Passed to `frame` as `stage`, e.g. "behind". */
  value: string;
  /** The toggle's name, e.g. "Behind a hero". */
  label: string;
  /** The toggle's icon (16px, currentColor). Default: a page with a headline. */
  icon?: ReactNode;
  render: (preview: ReactNode) => ReactNode;
}

export interface DocsPreviewProps {
  /** The live preview. */
  children: ReactNode;
  /** Source shown on the Code tab. Without it there are no tabs. */
  code?: string;
  lang?: string;
  /** Renders the code (e.g. with a highlighter). Default: a plain <pre>. */
  renderCode?: (code: string, lang: string) => ReactNode;
  /**
   * The Code tab's content while there is no `code`: e.g. a license gate, or a skeleton while the code
   * loads on demand. The tabs show when either is set.
   */
  codePanel?: ReactNode;
  /** Called when the reader switches tabs, e.g. to load the code the first time Code opens. */
  onTabChange?: (tab: "preview" | "code") => void;
  /** The open tab, controlled (e.g. a "View code" link outside the card); pair it with onTabChange. Unset: the card keeps its own. */
  tab?: "preview" | "code";
  /** An in-context stage for the preview, with a toolbar toggle (see DocsPreviewStage). */
  stage?: DocsPreviewStage;
  /** Demo controls under the preview, inside the card, after a hairline. Shown on the Preview tab and in full screen. */
  panel?: ReactNode;
  /** A named example: a heading above the card. */
  title?: ReactNode;
  /** Next to the title, e.g. a Free / Pro badge. */
  badge?: ReactNode;
  description?: ReactNode;
  /** Id for the title (for the table of contents). */
  titleId?: string;
  /** Heading level of the title. Default 3. */
  titleLevel?: 2 | 3 | 4;
  /** Remount the preview so entrance animations run again. Default true. */
  replay?: boolean;
  /** Expand the card to the whole window. Default true. */
  fullscreen?: boolean;
  /** URL of a page that renders just this preview. Enables the viewport and theme buttons. */
  frame?: (o: DocsPreviewFrameOptions) => string;
  viewports?: PreviewViewport[];
  /** The preview width, controlled (e.g. by Desktop / Tablet / Phone buttons outside the card); the toolbar's width switch then hides. Unset: the card keeps its own, remembered choice. */
  viewport?: PreviewViewport;
  /** Zoom steps, e.g. [0.5, 0.75, 1] for full-page blocks. Hidden with one step or none. */
  zoomLevels?: number[];
  /** Show the preview-only theme switch (needs `frame`). Default true when `frame` is set. */
  themeSwitch?: boolean;
  /** The preview's theme, controlled (e.g. by Light / Dark pictures outside the card). Unset: the card keeps its own. */
  previewTheme?: PreviewTheme;
  /** Called when the toolbar switches the preview theme. */
  onPreviewThemeChange?: (theme: PreviewTheme) => void;
  /** An "Open in new tab" link to `frame` at full width (needs `frame`). Default false. */
  newTab?: boolean;
  /** The surface behind the preview: a faint dot grid, or plain. Default "dots". */
  canvas?: "dots" | "plain";
  /** Extra buttons at the start of the toolbar. */
  toolbar?: ReactNode;
  /** No inner padding (for previews that bring their own spacing). */
  flush?: boolean;
  /** Minimum preview height in px. */
  minHeight?: number;
  className?: string;
}

/* ── Icons ── */

const I = ({ d, className }: { d: ReactNode; className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-4", className)}>
    {d}
  </svg>
);
const ICONS = {
  mobile: <I d={<><rect x="4.5" y="1.75" width="7" height="12.5" rx="1.75" /><path d="M7.25 11.75h1.5" /></>} />,
  tablet: <I d={<><rect x="2.5" y="1.75" width="11" height="12.5" rx="1.75" /><path d="M7.25 11.75h1.5" /></>} />,
  desktop: <I d={<><rect x="1.5" y="2.5" width="13" height="8.5" rx="1.5" /><path d="M5.5 13.5h5M8 11v2.5" /></>} />,
  replay: <I d={<path d="M2.75 8a5.25 5.25 0 1 0 1.6-3.77M2.5 2.75v2.5H5" />} />,
  expand: <I d={<path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9" />} />,
  collapse: <I d={<path d="M13.5 6.5h-4v-4M2.5 9.5h4v4M9.5 6.5l4-4M6.5 9.5l-4 4" />} />,
  sun: <I d={<><circle cx="8" cy="8" r="2.75" /><path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1.05 1.05M11.35 11.35l1.05 1.05M3.6 12.4l1.05-1.05M11.35 4.65l1.05-1.05" /></>} />,
  moon: <I d={<path d="M13.25 9.5A5.5 5.5 0 0 1 6.5 2.75a5.5 5.5 0 1 0 6.75 6.75Z" />} />,
  open: <I d={<path d="M9.5 2.5h4v4M13.5 2.5 7.5 8.5M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3" />} />,
  stage: <I d={<><rect x="1.75" y="2.25" width="12.5" height="11.5" rx="1.75" /><path d="M1.75 5h12.5M5 8.25h6M6.25 10.75h3.5" /></>} />,
};

const tool =
  "grid size-7 place-items-center rounded-[8px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-muted aria-pressed:text-foreground pointer-coarse:size-9";

/** A toolbar button; `keys` is its shortcut, shown as a key chip in the tooltip and announced with aria-keyshortcuts. */
function Tool({ label, onClick, pressed, keys, children }: { label: string; onClick: () => void; pressed?: boolean; keys?: string; children: ReactNode }) {
  return (
    <Tooltip content={label} description={keys}>
      <button type="button" aria-label={label} aria-pressed={pressed} aria-keyshortcuts={keys === "Esc" ? "Escape" : keys} onClick={onClick} className={tool}>
        {children}
      </button>
    </Tooltip>
  );
}

/** A faint dot grid behind the live preview: reads as a canvas without competing with the demo. */
const DOTS = "bg-[radial-gradient(color-mix(in_srgb,var(--foreground)_11%,transparent)_1px,transparent_1.2px)] bg-size-[16px_16px] bg-center";

/** Keys typed into a field or inside the demo belong there, never to the card's shortcuts. */
const ownsKeys = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || Boolean(t.closest("[data-docs-preview-body], [data-docs-preview-panel], [role=tabpanel]")));

const VIEWPORT_LABEL: Record<PreviewViewport, string> = { desktop: "Desktop", tablet: "Tablet", mobile: "Phone" };

/** The viewer's width choice, remembered in localStorage (every read and write guarded: it can be blocked or full). */
function useViewport() {
  const [viewport, setViewport] = useState<PreviewViewport>("desktop");
  // Read after mount, so server and first client render agree.
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is read after mount so the server and first client render agree
      setViewport(parseViewport(localStorage.getItem(VIEWPORT_KEY)));
    } catch {
      /* storage unavailable: keep the default */
    }
  }, []);
  const choose = (v: PreviewViewport) => {
    setViewport(v);
    try {
      localStorage.setItem(VIEWPORT_KEY, v);
    } catch {
      /* not remembered */
    }
  };
  return [viewport, choose] as const;
}

/** Whether the window is wide enough (sm, 640px) to host the width switch. */
function useRoomForSwitch() {
  const [room, setRoom] = useState(true);
  useEffect(() => {
    if (typeof matchMedia === "undefined") return;
    const mq = matchMedia("(min-width: 640px)");
    const on = () => setRoom(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return room;
}

/**
 * The Preview / Code swap (a few times per visit: the standard tier). Both panels sit in one grid cell. The box
 * follows the panel that is showing: its one row is set to that panel's measured height and moves there through
 * `grid-template-rows` (the one layout transition su-motion allows) over --su-dur-slow on --su-ease-inout, since
 * something already on screen resizes. The taller idle panel is clipped meanwhile. The panel that arrives fades in
 * and rises 4px over --su-dur; the one that leaves goes back down the same way in --su-dur-fast, both on
 * --su-ease-out. The idle panel is invisible and inert, so only one is ever in the accessibility tree. The first
 * height is set without a transition, and `data-su-m` lets the reduced-motion rule in some-uiux.css make it instant.
 */
const ROWS = "transition-[grid-template-rows] duration-(--su-dur-slow) ease-(--su-ease-inout)";

/** The height of whichever panel is showing, kept current while either resizes (a demo that grows, a frame). */
function useActiveHeight(active: "preview" | "code", enabled: boolean) {
  const preview = useRef<HTMLDivElement>(null);
  const code = useRef<HTMLDivElement>(null);
  const [h, setH] = useState<{ preview: number; code: number }>({ preview: 0, code: 0 });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!enabled || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setH({ preview: preview.current?.offsetHeight ?? 0, code: code.current?.offsetHeight ?? 0 }));
    for (const el of [preview.current, code.current]) if (el) ro.observe(el);
    return () => ro.disconnect();
  });
  const px = active === "code" && h.code > 0 ? h.code : h.preview;
  // Turn the transition on only after the first height is in place, so nothing plays on mount.
  useEffect(() => {
    if (!px || ready) return;
    const raf = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(raf);
  }, [px, ready]);
  return { preview, code, rows: enabled && px > 0 ? `${px}px` : undefined, animate: ready };
}
const SWAP_ON = "visible translate-none opacity-100 transition-[opacity,translate,visibility] duration-(--su-dur) ease-(--su-ease-out)";
const SWAP_OFF = "invisible translate-y-1 opacity-0 transition-[opacity,translate,visibility] duration-(--su-dur-fast) ease-(--su-ease-out)";
const swap = (on: boolean) => (on ? SWAP_ON : SWAP_OFF);
/** The tool cluster only fades (no rise): it is small and its place is fixed. */
const FADE_ON = "visible opacity-100 transition-[opacity,visibility] duration-(--su-dur) ease-(--su-ease-out)";
const FADE_OFF = "invisible opacity-0 transition-[opacity,visibility] duration-(--su-dur-fast) ease-(--su-ease-out)";
const swapFade = (on: boolean) => (on ? FADE_ON : FADE_OFF);

const ORDER: PreviewViewport[] = ["desktop", "tablet", "mobile"];

const Sep = () => <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />;

/** Whether the page itself is in dark mode (the `.dark` class on <html>). */
function usePageTheme(): PreviewTheme {
  const [t, setT] = useState<PreviewTheme>("light");
  useEffect(() => {
    const el = document.documentElement;
    const read = () => setT(el.classList.contains("dark") ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  return t;
}

function CopyCode({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      // A hook for the host site (e.g. a sign-in gate on code copies); no styling or behaviour here.
      data-copy="code"
      onClick={async () => {
        try {
          await writeClipboard(text);
        } catch {
          return;
        }
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
      className="h-7 rounded-[8px] px-2 text-[12px] font-medium text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:h-9 pointer-coarse:px-2.5"
    >
      <span aria-live="polite">{done ? "Copied" : "Copy"}</span>
    </button>
  );
}

/** The toolbar of the card, h-11: what full screen subtracts from the window height. */
const FULL_TOOLBAR = 44;

/** Iframe that grows to its page's height (the framed page posts `{ type: "su-frame-height", height }`). */
function Frame({ src, width, zoom, minHeight, measured, fill }: { src: string; width: number | null; zoom: number; minHeight: number; measured: boolean; fill?: boolean }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [posted, setPosted] = useState<number | null>(null);
  const tellRef = useRef<() => void>(() => {});
  const height = frameHeight(posted, minHeight, measured);
  const [avail, setAvail] = useState(0);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow) return;
      const h = (e.data as { type?: string; height?: number } | null)?.height;
      if ((e.data as { type?: string })?.type === "su-frame-height") {
        // The page is up (it posts once it mounts): tell it the full-screen height now, in case it missed the first one.
        tellRef.current();
        if (typeof h === "number") setPosted(Math.ceil(h));
      }
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAvail(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Full screen: the frame fills the window under the toolbar (FULL_TOOLBAR) instead of keeping its inline height.
  const [vh, setVh] = useState(0);
  useEffect(() => {
    if (!fill) return;
    const on = () => setVh(window.innerHeight);
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, [fill]);
  // In full screen the framed page is told its window height, so a canvas-like demo in it can fill it (--su-frame-h there).
  const filled = fill && vh ? Math.max(240, (vh - FULL_TOOLBAR - 32) / (width ? fitScale(width, avail - 32, zoom) : zoom)) : null;
  const tell = useCallback(() => ref.current?.contentWindow?.postMessage({ type: "su-frame-fill", height: filled }, location.origin), [filled]);
  useLayoutEffect(() => {
    tellRef.current = tell;
  });
  useEffect(tell, [tell]);
  const w = width ?? (avail ? avail / zoom : 0);
  const scale = width ? fitScale(width, avail - 32, zoom) : zoom;
  const h = fill && vh ? Math.max(240, (vh - FULL_TOOLBAR - 32) / scale) : height;
  return (
    <div ref={box} className={cn("flex justify-center overflow-hidden", width && "py-4")}>
      <div style={{ width: w * scale, height: h * scale }} className={cn("relative shrink-0", width && "rounded-xl shadow-[0_0_0_1px_var(--border)]")}>
        <iframe
          ref={ref}
          src={src}
          title="Preview"
          loading="lazy"
          onLoad={tell}
          style={{ width: w, height: h, transform: `scale(${scale})` }}
          className={cn("absolute top-0 left-0 origin-top-left border-0 border-border bg-background", width && "rounded-xl")}
        />
      </div>
    </div>
  );
}

export function DocsPreview({
  children,
  code,
  lang = "tsx",
  renderCode,
  codePanel,
  onTabChange,
  tab: tabProp,
  stage,
  panel,
  title,
  badge,
  description,
  titleId,
  titleLevel = 3,
  replay = true,
  fullscreen = true,
  frame,
  viewports = ["mobile", "tablet", "desktop"],
  viewport: viewportProp,
  zoomLevels,
  themeSwitch,
  toolbar,
  flush,
  minHeight = 0,
  previewTheme,
  onPreviewThemeChange,
  newTab = false,
  canvas = "dots",
  className,
}: DocsPreviewProps) {
  const id = useId();
  const [ownTab, setTabState] = useState<"preview" | "code">("preview");
  const tab = tabProp ?? ownTab;
  const setTab = (t: "preview" | "code") => {
    setTabState(t);
    onTabChange?.(t);
  };
  // The in-context stage starts off: the server and the first client render show the plain card.
  const [staged, setStaged] = useState(false);
  const stageOn = Boolean(stage) && staged;
  const frameOptions = (o: DocsPreviewFrameOptions): DocsPreviewFrameOptions => (stageOn ? { ...o, stage: stage!.value } : o);
  const [run, setRun] = useState(0);
  const [full, setFull] = useState(false);
  const [chosen, setViewport] = useViewport();
  // On a narrow window the switch is hidden, so a remembered Phone or Tablet width must not apply either.
  const viewport = useRoomForSwitch() ? (viewportProp ?? chosen) : "desktop";
  const pageTheme = usePageTheme();
  const [ownTheme, setOwnTheme] = useState<PreviewTheme | null>(null);
  const theme = previewTheme ?? ownTheme ?? pageTheme;
  const flipTheme = () => {
    const t = theme === "dark" ? "light" : "dark";
    setOwnTheme(t);
    onPreviewThemeChange?.(t);
  };
  const zooms = zoomLevels && zoomLevels.length > 1 ? zoomLevels : null;
  const [zoom, setZoom] = useState(1);
  // CSS zoom changes the boxes previews measure without resizing the window: tell them, so blocks that
  // re-measure on window resize redraw their lines. The demo stays mounted (its state is kept).
  const zoomed = useRef(false);
  useEffect(() => {
    if (!zoomed.current) {
      zoomed.current = true;
      return;
    }
    const raf = requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
    return () => cancelAnimationFrame(raf);
  }, [zoom]);
  const card = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const preview = useRef<HTMLDivElement>(null);
  const [inlineHeight, setInlineHeight] = useState(minHeight);
  // Whether the inline preview was ever measured taller than the floor: a width restored from storage opens framed, with nothing measured.
  const [measured, setMeasured] = useState(false);

  const framed = Boolean(frame) && (viewport !== "desktop" || theme !== pageTheme);
  const showTheme = Boolean(frame) && (themeSwitch ?? true);

  // Remember the inline height so the iframe opens at about the same size.
  useEffect(() => {
    if (framed || !preview.current) return;
    const el = preview.current;
    const ro = new ResizeObserver(() => {
      setInlineHeight(Math.max(minHeight, el.offsetHeight));
      // A reading at or under the floor is the first paint before the demo laid out, not a measure.
      if (el.offsetHeight > 240) setMeasured(true);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [framed, minHeight]);

  // Leaves full screen and hands focus back to the button that opened it.
  function close() {
    setFull(false);
    opener.current?.focus();
  }
  useEffect(() => {
    if (!full) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      setFull(false);
      opener.current?.focus();
    };
    // Escape pressed inside a framed preview, handed over by that page (keys never cross the frame).
    const onMessage = (e: MessageEvent) => {
      const d = e.data as { type?: string; key?: string } | null;
      if (e.origin !== location.origin || d?.type !== "su-frame-key" || d.key !== "Escape") return;
      if (![...(card.current?.querySelectorAll("iframe") ?? [])].some((f) => f.contentWindow === e.source)) return;
      setFull(false);
      opener.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("message", onMessage);
    card.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("message", onMessage);
    };
  }, [full]);
  const toggleFull = () => {
    if (full) close();
    else {
      opener.current = document.activeElement as HTMLElement | null;
      setFull(true);
    }
  };

  const H = `h${titleLevel}` as "h2" | "h3" | "h4";
  const text = code?.trim();
  const tabs = Boolean(text || codePanel);
  // The code mounts on first use (it is highlighted then), one frame after the tab changes so it can fade in.
  const [codeSeen, setCodeSeen] = useState(false);
  useEffect(() => {
    if (tab !== "code" || codeSeen) return;
    const raf = requestAnimationFrame(() => setCodeSeen(true));
    return () => cancelAnimationFrame(raf);
  }, [tab, codeSeen]);
  const codeOn = tab === "code" && codeSeen;
  const copyOn = tab === "code" && Boolean(text);
  // Full-height (fullscreen) previews fill the viewport, so only the inline box follows the panel's height.
  const { preview: fitPreview, code: fitCode, rows: fitRows, animate: fitAnimate } = useActiveHeight(codeOn ? "code" : "preview", tabs && !full);

  // The demo controls row under the preview takes room in full screen: measured, so --su-demo-h leaves it out.
  const panelRef = useRef<HTMLDivElement>(null);
  const [panelH, setPanelH] = useState(0);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- outside full screen the controls row takes no room, so the measure resets
    if (!full || typeof ResizeObserver === "undefined") return setPanelH(0);
    const el = panelRef.current;
    if (!el) return setPanelH(0);
    const ro = new ResizeObserver(() => setPanelH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [full, panel, framed]);

  const body = framed ? (
    <Frame key={`${viewport}-${theme}-${stageOn}-${run}`} src={frame!(frameOptions({ viewport, theme }))} width={VIEWPORT_WIDTH[viewport]} zoom={zoom} minHeight={Math.max(240, inlineHeight)} measured={measured} fill={full} />
  ) : (
    <div
      ref={preview}
      /* In full screen, --su-full-h is the height left under the toolbar (in this zoom's units): a preview that is itself an iframe can use it, e.g. h-[var(--su-full-h,720px)]. --su-demo-h is what is left for the demo itself, after the padding and the controls row: a canvas-like demo sizes to it, e.g. h-[var(--su-demo-h,560px)], and keeps its inline height outside full screen. */
      style={
        zoom !== 1 || full
          ? {
              ...(zoom !== 1 ? { zoom } : {}),
              ...(full
                ? ({ "--su-full-h": `calc((100dvh - ${FULL_TOOLBAR}px) / ${zoom})`, "--su-demo-h": demoHeightCss(FULL_TOOLBAR, 0, panelH, zoom) } as CSSProperties)
                : {}),
            }
          : undefined
      }
      // A staged demo draws its own backdrop edge to edge, so it takes no inset (the stage toggle covers full screen too).
      className={cn(!flush && !stageOn && (full ? "p-4" : "p-3 sm:p-4"))}>
      <div key={run} style={minHeight ? { minHeight } : undefined}>
        {stageOn ? stage!.render(children) : children}
      </div>
    </div>
  );

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      {title && (
        <div>
          <H id={titleId} className="flex scroll-mt-24 flex-wrap items-center gap-2 text-[15px] font-semibold tracking-tight">
            {title}
            {badge}
          </H>
          {description && <p className="mt-1 text-[13.5px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
      )}
      <div
        ref={card}
        tabIndex={full ? -1 : undefined}
        role={full ? "dialog" : undefined}
        aria-modal={full || undefined}
        aria-label={full ? "Preview, full screen" : undefined}
        data-fullscreen={full || undefined}
        onKeyDown={(e) => {
          if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat || ownsKeys(e.target)) return;
          const k = e.key.toLowerCase();
          if (k === "f" && fullscreen) toggleFull();
          else if (k === "r" && replay && tab === "preview") setRun((r) => r + 1);
          else if (k === "t" && showTheme && tab === "preview") flipTheme();
          else return;
          e.preventDefault();
        }}
        className={cn(
          "min-w-0 outline-none",
          canvas === "dots" && DOTS,
          full
            ? "fixed inset-0 z-50 flex flex-col overflow-auto bg-background"
            : "overflow-clip rounded-2xl border bg-muted/20 shadow-[0_1px_2px_rgb(0_0_0/0.03),0_16px_40px_-28px_rgb(0_0_0/0.22)] dark:bg-muted/10 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.04)]",
        )}
      >
        <div className="sticky top-0 z-10 flex h-11 items-center justify-between gap-2 border-b bg-card/85 px-2 backdrop-blur-md backdrop-saturate-150">
          {tabs ? (
            <SegmentedControl
              size="sm"
              role="tablist"
              aria-label="Example view"
              value={tab}
              onValueChange={(v) => setTab(v as "preview" | "code")}
              options={[
                { value: "preview", label: "Preview", id: `${id}-preview`, controls: `${id}-preview-panel` },
                { value: "code", label: "Code", id: `${id}-code`, controls: `${id}-code-panel` },
              ]}
            />
          ) : (
            <span data-md="skip" className="px-2.5 text-[13px] font-medium">Preview</span>
          )}
          {/* Tools and Copy share one cell: they cross-fade, and Copy stays at the right edge. */}
          <div className="grid justify-items-end">
            <TooltipGroup>
            <div role="toolbar" aria-label="Preview tools" data-su-m="" inert={copyOn} className={cn("col-start-1 row-start-1 flex items-center", swapFade(!copyOn))}>
              {toolbar}
              {frame && viewports.length > 1 && !viewportProp && (
                <div className="hidden items-center sm:flex">
                  <SegmentedControl
                    size="sm"
                    aria-label="Preview width"
                    value={viewport}
                    onValueChange={(v) => setViewport(v as PreviewViewport)}
                    options={[...viewports].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).map((v) => ({ value: v, label: VIEWPORT_LABEL[v], icon: ICONS[v] }))}
                  />
                  <Sep />
                </div>
              )}
              {zooms && (
                <div className="hidden items-center sm:flex">
                  {zooms.map((z) => (
                    <Tooltip key={z} content={`Zoom ${Math.round(z * 100)}%`}>
                      <button type="button" aria-pressed={zoom === z} onClick={() => setZoom(z)} className={cn(tool, "w-auto px-1.5 font-mono text-[11.5px] tabular-nums pointer-coarse:w-auto pointer-coarse:px-2")}>
                        {Math.round(z * 100)}%
                      </button>
                    </Tooltip>
                  ))}
                  <Sep />
                </div>
              )}
              {stage && (
                <Tooltip content={stageOn ? "Back to the plain card" : stage.label}>
                  <button
                    type="button"
                    aria-label={stage.label}
                    aria-pressed={stageOn}
                    onClick={() => setStaged((s) => !s)}
                    className={cn(tool, "flex w-auto items-center gap-1.5 px-1.5 text-[12px] font-medium")}
                  >
                    {stage.icon ?? ICONS.stage}
                    {/* The name shows where the toolbar has room; the button keeps its accessible name either way. */}
                    <span aria-hidden="true" className="hidden md:inline">
                      {stage.label}
                    </span>
                  </button>
                </Tooltip>
              )}
              {showTheme && (
                <Tool label={theme === "dark" ? "Preview in light" : "Preview in dark"} keys="T" onClick={flipTheme}>
                  {theme === "dark" ? ICONS.sun : ICONS.moon}
                </Tool>
              )}
              {replay && (
                <Tool label="Replay" keys="R" onClick={() => setRun((r) => r + 1)}>
                  {ICONS.replay}
                </Tool>
              )}
              {newTab && frame && (
                <Tooltip content="Open in new tab">
                  <a href={frame(frameOptions({ viewport: "desktop", theme }))} target="_blank" rel="noopener" aria-label="Open in new tab" className={tool}>
                    {ICONS.open}
                  </a>
                </Tooltip>
              )}
              {fullscreen && (
                <Tool label={full ? "Exit full screen" : "Full screen"} keys={full ? "Esc" : "F"} onClick={toggleFull}>
                  {full ? ICONS.collapse : ICONS.expand}
                </Tool>
              )}
            </div>
            </TooltipGroup>
            {text && (
              <div data-su-m="" inert={!copyOn} className={cn("col-start-1 row-start-1", swapFade(copyOn))}>
                <CopyCode text={text} />
              </div>
            )}
          </div>
        </div>
        {/* The preview stays mounted on the Code tab (live demos keep their state); the code mounts on first use. */}
        <div
          data-su-m=""
          className={cn("grid", full && "min-h-0 flex-1 overflow-auto", fitRows && "overflow-hidden", fitRows && fitAnimate && ROWS)}
          style={fitRows ? { gridTemplateRows: fitRows } : undefined}
        >
          <div
            ref={fitPreview}
            data-docs-preview-body=""
            data-toc="false"
            data-su-m=""
            id={`${id}-preview-panel`}
            role={tabs ? "tabpanel" : undefined}
            aria-labelledby={tabs ? `${id}-preview` : undefined}
            inert={tab !== "preview"}
            className={cn("col-start-1 row-start-1 min-w-0", full ? "flex flex-col" : "self-start", swap(tab === "preview"))}
          >
            {/* The example fills the space above the controls, so a stage demo's own pattern reaches the edges. */}
            <div className={cn(full && "flex min-h-0 flex-1 flex-col [&>*]:h-full")}>{body}</div>
            {panel && !framed && (
              <div ref={panelRef} data-docs-preview-panel="" className={cn("border-t px-3 py-3 sm:px-4", full && "sticky bottom-0 mt-auto bg-background")}>
                {panel}
              </div>
            )}
          </div>
          {tabs && (tab === "code" || codeSeen) && (
            <div
              ref={fitCode}
              id={`${id}-code-panel`}
              role="tabpanel"
              aria-labelledby={`${id}-code`}
              data-su-m=""
              inert={!codeOn}
              className={cn("col-start-1 row-start-1 min-w-0 bg-card", !full && "self-start", swap(codeOn))}
            >
              <div className={cn("su-scroll overflow-auto", full ? "h-full" : "max-h-[560px]")}>
                {!text ? (
                  codePanel
                ) : renderCode ? (
                  renderCode(text, lang)
                ) : (
                  <CodeBlock flush copy={false} wrapToggle={false} code={text} language={lang} trim={false} className="[&_pre]:px-1" />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
