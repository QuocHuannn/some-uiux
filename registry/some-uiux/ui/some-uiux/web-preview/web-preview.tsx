"use client";
/** @registry name="web-preview" type="ui" title="Web Preview" description="A live preview of the app an agent is building: an address bar with back, forward and reload, a loading bar, desktop, tablet and phone widths, open in a new tab, and a console with errors and warnings counted." */
// Adapted from vercel/ai-elements (Apache-2.0, © 2023 Vercel, Inc.) packages/elements/src/web-preview.tsx @ca8be60. Modified by some-uiux.

import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export type PreviewDevice = "desktop" | "tablet" | "phone";
export type ConsoleLevel = "log" | "info" | "warn" | "error";

export interface ConsoleEntry {
  /** Default: its index. */
  id?: string;
  level: ConsoleLevel;
  message: string;
  /** ms since epoch. */
  at?: number;
  /** e.g. `checkout.tsx:42`. */
  source?: string;
}

export interface WebPreviewProps {
  /** The address shown (controlled). */
  url?: string;
  defaultUrl?: string;
  /** The reader went to a new address: typed it, or used back or forward. Load it into `src` / `srcDoc`. */
  onNavigate?: (url: string) => void;
  /** What the frame loads. Default: the url. */
  src?: string;
  /** Or a whole HTML document for the frame. */
  srcDoc?: string;
  /** The frame's accessible name. Default "Preview". */
  title?: string;
  /** Default "allow-scripts allow-forms allow-popups". Add allow-same-origin only for pages you trust. */
  sandbox?: string;
  /** Console lines from the page; your app collects them (postMessage, a dev server, a runtime). */
  logs?: ConsoleEntry[];
  onClearLogs?: () => void;
  defaultConsoleOpen?: boolean;
  device?: PreviewDevice;
  /** Default "desktop". */
  defaultDevice?: PreviewDevice;
  onDeviceChange?: (device: PreviewDevice) => void;
  /** Called on reload, after the frame reloads. */
  onReload?: () => void;
  /** Frame height in px. Default 420. */
  height?: number;
  /** Shown over the frame, e.g. "Starting the dev server…". */
  overlay?: ReactNode;
  className?: string;
}

const WIDTH: Record<PreviewDevice, number | undefined> = { desktop: undefined, tablet: 768, phone: 390 };

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Back = () => (
  <svg {...S}>
    <path d="M12.5 8h-9m3.5-3.75L3.25 8 7 11.75" />
  </svg>
);
const Forward = () => (
  <svg {...S}>
    <path d="M3.5 8h9M9 4.25 12.75 8 9 11.75" />
  </svg>
);
const Reload = () => (
  <svg {...S}>
    <path d="M13 8a5 5 0 1 1-1.46-3.54M13 2.75v2.5h-2.5" />
  </svg>
);
const External = () => (
  <svg {...S}>
    <path d="M9.25 2.75h4v4M13 3l-5.5 5.5M11.5 9.5v2.75a1 1 0 0 1-1 1h-6.75a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1H6.5" />
  </svg>
);
const Terminal = () => (
  <svg {...S}>
    <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2" />
    <path d="m4.75 6.25 2 1.75-2 1.75M8.5 10h3" />
  </svg>
);
const Lock = () => (
  <svg {...S} className="size-3.5 flex-none text-muted-foreground">
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
    <path d="M5.5 7V5.25a2.5 2.5 0 0 1 5 0V7" />
  </svg>
);
const Chevron = ({ open }: { open: boolean }) => (
  <svg {...S} className={cn("size-3.5 text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-inout) motion-reduce:transition-none", open ? "rotate-90" : "-rotate-90")}>
    <path d="m6 4 4 4-4 4" />
  </svg>
);
const LEVEL: Record<ConsoleLevel, { word: string; ink: string; row: string; glyph: ReactNode }> = {
  error: {
    word: "Error",
    ink: "text-red-700 dark:text-red-300",
    row: "bg-red-500/[0.06] dark:bg-red-400/[0.07]",
    glyph: (
      <svg {...S} className="size-3.5">
        <circle cx="8" cy="8" r="5.75" />
        <path d="m6 6 4 4m0-4-4 4" />
      </svg>
    ),
  },
  warn: {
    word: "Warning",
    ink: "text-amber-800 dark:text-amber-300",
    row: "bg-amber-500/[0.07] dark:bg-amber-400/[0.07]",
    glyph: (
      <svg {...S} className="size-3.5">
        <path d="M7.13 2.5a1 1 0 0 1 1.74 0l5.2 9.25a1 1 0 0 1-.87 1.5H2.8a1 1 0 0 1-.87-1.5L7.13 2.5Z" />
        <path d="M8 6.25V9M8 11.1v.15" />
      </svg>
    ),
  },
  info: {
    word: "Info",
    ink: "text-sky-700 dark:text-sky-300",
    row: "",
    glyph: (
      <svg {...S} className="size-3.5">
        <circle cx="8" cy="8" r="5.75" />
        <path d="M8 7.25V11M8 5v.15" />
      </svg>
    ),
  },
  log: {
    word: "Log",
    ink: "text-muted-foreground",
    row: "",
    glyph: (
      <svg {...S} className="size-3.5">
        <path d="m5.5 5.5 2.5 2.5-2.5 2.5" />
      </svg>
    ),
  },
};

/** Adds https:// to a bare host ("localhost:3000/a" → "http://…" for localhost); keeps paths and full URLs as typed. */
export function normalizeUrl(input: string): string {
  const v = input.trim();
  if (!v || v.startsWith("/") || /^[a-z][a-z\d+.-]*:/i.test(v)) return v;
  return `${/^(localhost|127\.|\[::1\])/.test(v) ? "http" : "https"}://${v}`;
}

const iconButton = cn(
  "inline-flex size-7 flex-none cursor-pointer items-center justify-center rounded-[7px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.06] hover:text-foreground disabled:pointer-events-none disabled:opacity-40 pointer-coarse:size-9 [&_svg]:size-4",
  focusRing,
);

const never = () => () => {};

/** A live preview: address bar, history, reload, device widths, console. It renders an iframe; your app decides what loads in it. */
export function WebPreview({
  url: urlProp,
  defaultUrl = "",
  onNavigate,
  src,
  srcDoc,
  title = "Preview",
  sandbox = "allow-scripts allow-forms allow-popups",
  logs = [],
  onClearLogs,
  defaultConsoleOpen = false,
  device: deviceProp,
  defaultDevice = "desktop",
  onDeviceChange,
  onReload,
  height = 420,
  overlay,
  className,
}: WebPreviewProps) {
  const [ownUrl, setOwnUrl] = useState(defaultUrl);
  const url = urlProp ?? ownUrl;
  const [draft, setDraft] = useState(url);
  const [history, setHistory] = useState<{ stack: string[]; at: number }>({ stack: [url], at: 0 });
  const [ownDevice, setOwnDevice] = useState<PreviewDevice>(defaultDevice);
  const device = deviceProp ?? ownDevice;
  const [consoleOpen, setConsoleOpen] = useState(defaultConsoleOpen);
  const [reloads, setReloads] = useState(0);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  // The frame mounts in the browser only: one rendered on the server can finish loading before hydration, and its load event would be lost.
  const mounted = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const logRef = useRef<HTMLOListElement>(null);
  const consoleId = useId();
  const inputId = useId();

  // A url changed from outside (the agent navigated): show it, and record it in history.
  const [seenUrl, setSeenUrl] = useState(url);
  if (seenUrl !== url) {
    setSeenUrl(url);
    if (!editing) setDraft(url);
    // An empty first entry was no page: the first real one takes its place, so Back does not lead to a blank.
    const kept = history.stack.slice(0, history.at + 1).filter(Boolean);
    if (history.stack[history.at] !== url) setHistory({ stack: [...kept, url], at: kept.length });
  }
  // Every new page starts loading until the frame says it is done.
  const frameKey = `${src ?? url}|${srcDoc ?? ""}|${reloads}`;
  const [shownKey, setShownKey] = useState(frameKey);
  if (shownKey !== frameKey) {
    setShownKey(frameKey);
    setLoading(true);
  }
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [logs.length, consoleOpen]);

  const go = (next: string) => {
    if (urlProp === undefined) setOwnUrl(next);
    setEditing(false);
    setDraft(next);
    onNavigate?.(next);
  };
  const step = (d: -1 | 1) => {
    const at = history.at + d;
    const target = history.stack[at];
    if (target === undefined) return;
    setHistory({ ...history, at });
    go(target);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setEditing(false);
    const next = normalizeUrl(draft);
    if (!next) return setDraft(url);
    if (next === url) return reload();
    go(next);
  };
  const reload = () => {
    setReloads((n) => n + 1);
    onReload?.();
  };
  const setDevice = (d: PreviewDevice) => {
    if (deviceProp === undefined) setOwnDevice(d);
    onDeviceChange?.(d);
  };

  const errors = logs.filter((l) => l.level === "error").length;
  const warnings = logs.filter((l) => l.level === "warn").length;
  const external = safeHref(url && /^https?:/.test(url) ? url : undefined);
  const secure = /^https:/.test(url);
  const width = WIDTH[device];

  return (
    <section data-slot="web-preview" aria-label={title} className={cn("@container flex min-w-0 flex-col overflow-hidden rounded-[14px] border border-border bg-card text-card-foreground", className)}>
      <div className="flex min-h-11 flex-wrap items-center gap-1 border-b border-border bg-muted/40 px-1.5 py-1.5">
        <div className="flex items-center">
          <button type="button" className={iconButton} aria-label="Back" title="Back" disabled={history.at === 0} onClick={() => step(-1)}>
            <Back />
          </button>
          <button type="button" className={iconButton} aria-label="Forward" title="Forward" disabled={history.at >= history.stack.length - 1} onClick={() => step(1)}>
            <Forward />
          </button>
          <button
            type="button"
            className={iconButton}
            aria-label="Reload"
            title="Reload"
            onClick={reload}
          >
            <Reload />
          </button>
        </div>
        <form onSubmit={submit} className="order-last flex min-w-0 basis-full @[36rem]:order-none @[36rem]:basis-auto @[36rem]:flex-1" role="search" aria-label="Address">
          <label htmlFor={inputId} className="sr-only">
            Address
          </label>
          <div className="flex h-8 min-w-0 flex-1 items-center gap-1.5 rounded-[8px] border border-border bg-background px-2.5 focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ring focus-within:outline-solid pointer-coarse:h-10">
            {secure && <Lock />}
            <input
              id={inputId}
              value={draft}
              onChange={(e) => {
                setEditing(true);
                setDraft(e.target.value);
              }}
              onFocus={(e) => e.currentTarget.select()}
              onBlur={() => {
                setEditing(false);
                setDraft(url);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setEditing(false);
                  setDraft(url);
                  e.currentTarget.blur();
                }
              }}
              spellCheck={false}
              autoComplete="off"
              enterKeyHint="go"
              placeholder="Enter an address"
              className="h-full min-w-0 flex-1 bg-transparent font-mono text-[12.5px] text-foreground outline-none placeholder:font-sans placeholder:text-muted-foreground"
            />
          </div>
        </form>
        <div className="ml-auto flex items-center gap-1">
          <SegmentedControl
            aria-label="Width"
            size="sm"
            value={device}
            onValueChange={(v) => setDevice(v as PreviewDevice)}
            options={[
              { value: "desktop", label: "Desktop" },
              { value: "tablet", label: "Tablet" },
              { value: "phone", label: "Phone" },
            ]}
          />
          {external && (
            <a href={external} target="_blank" rel="noreferrer noopener" className={iconButton} aria-label="Open in a new tab" title="Open in a new tab">
              <External />
            </a>
          )}
        </div>
      </div>

      <div className="relative">
        <div aria-hidden="true" className={cn("absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden transition-opacity duration-(--su-dur) ease-(--su-ease-out)", loading ? "opacity-100" : "opacity-0")}>
          <div className="h-full w-1/3 animate-[su-sweep_1.1s_ease-in-out_infinite] bg-[color:var(--su-accent,var(--primary))] motion-reduce:w-full motion-reduce:animate-none motion-reduce:opacity-40" />
        </div>
        <span role="status" aria-live="polite" className="sr-only">
          {loading ? "Loading preview" : ""}
        </span>
        <div className={cn("overflow-x-auto", width && "bg-muted/50 dark:bg-muted/30")} style={{ height }}>
          <div className={cn("mx-auto h-full bg-white transition-[width] duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none", width && "border-x border-border")} style={{ width: width ?? "100%" }}>
            {mounted && <iframe key={frameKey} title={title} src={srcDoc === undefined ? src ?? (url || undefined) : undefined} srcDoc={srcDoc} sandbox={sandbox} onLoad={() => setLoading(false)} className="block size-full border-0 bg-white" />}
          </div>
        </div>
        {overlay && <div className="absolute inset-0 z-20 flex items-center justify-center bg-card/85 p-6 text-center text-[13.5px] text-muted-foreground backdrop-blur-[2px]">{overlay}</div>}
      </div>

      <div className="border-t border-border">
        <div className="flex min-h-9 items-center gap-2 pr-1.5 pl-1.5">
          <button type="button" aria-expanded={consoleOpen} aria-controls={consoleOpen ? consoleId : undefined} onClick={() => setConsoleOpen(!consoleOpen)} className={cn("inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[7px] px-1.5 text-[12.5px] font-medium text-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.06] pointer-coarse:h-9 [&_svg]:size-3.5", focusRing)}>
            <Chevron open={consoleOpen} />
            <Terminal />
            Console
          </button>
          <span className="flex items-center gap-2 text-[12px] tabular-nums">
            {errors > 0 && <span className="font-medium text-red-700 dark:text-red-300">{errors === 1 ? "1 error" : `${errors} errors`}</span>}
            {warnings > 0 && <span className="font-medium text-amber-800 dark:text-amber-300">{warnings === 1 ? "1 warning" : `${warnings} warnings`}</span>}
            {errors + warnings === 0 && <span className="text-muted-foreground">{logs.length ? `${logs.length} ${logs.length === 1 ? "message" : "messages"}` : "No messages"}</span>}
          </span>
          {consoleOpen && onClearLogs && logs.length > 0 && (
            <button type="button" onClick={onClearLogs} className={cn("ml-auto inline-flex h-7 cursor-pointer items-center rounded-[7px] px-2 text-[12.5px] font-medium text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground pointer-coarse:h-9", focusRing)}>
              Clear
            </button>
          )}
        </div>
        {consoleOpen && (
          <div id={consoleId} className="border-t border-border">
            {logs.length === 0 ? (
              <p className="m-0 px-3 py-4 text-center text-[12.5px] text-muted-foreground">The page has not logged anything.</p>
            ) : (
              <ol ref={logRef} aria-label="Console messages" tabIndex={0} className={cn("m-0 max-h-48 list-none divide-y divide-border/70 overflow-y-auto p-0", focusRing, "focus-visible:-outline-offset-2")}>
                {logs.map((l, i) => {
                  const lv = LEVEL[l.level];
                  return (
                    <li key={l.id ?? i} className={cn("flex items-start gap-2 px-3 py-1.5", lv.row)}>
                      <span className={cn("mt-[3px] flex flex-none", lv.ink)}>{lv.glyph}</span>
                      <span className="sr-only">{lv.word}: </span>
                      <span className={cn("min-w-0 flex-1 font-mono text-[12px] leading-[1.6] break-words whitespace-pre-wrap", l.level === "error" || l.level === "warn" ? lv.ink : "text-foreground")}>{l.message}</span>
                      {l.source && <span className="hidden flex-none font-mono text-[11.5px] leading-[1.75] text-muted-foreground @[30rem]:inline">{l.source}</span>}
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
