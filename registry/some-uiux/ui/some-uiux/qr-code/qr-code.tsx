"use client";
/** @registry name="qr-code" type="ui" title="QR Code" description="Encodes text or a URL as a QR code drawn in SVG: error-correction level, quiet zone, dark-on-light in both themes, an optional centre mark, a caption, and copy, PNG and SVG actions. Bundles an open-source QR generator (MIT; see THIRD_PARTY_NOTICES.md)." */
// Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/qr-code.tsx @8385bba.
// The encoder in qrcodegen.ts is nayuki/QR-Code-generator (MIT, © Project Nayuki) @9a217d4.

import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { cn, writeClipboard } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { encodeQr, markHole, pixelFit, qrPath, type QRCodeLevel } from "./qr-code-utils";

export type { QRCodeLevel } from "./qr-code-utils";
export { encodeQr, LEVEL_RECOVERY, markHole, MAX_MARK, pixelFit, qrPath, utf8Length } from "./qr-code-utils";

export type QRCodeAction = "copy" | "png" | "svg";

export interface QRCodeProps extends Omit<HTMLAttributes<HTMLElement>, "children" | "color"> {
  /** The text or URL to encode. Empty shows the empty state. */
  value: string;
  /** Error correction: L 7%, M 15%, Q 25%, H 30% of the code can be lost and still read. Default "M"; a mark forces "H". */
  level?: QRCodeLevel;
  /** Width and height in px. The code shrinks to fit a narrower parent. Default 160. */
  size?: number;
  /** Quiet zone around the code, in modules. Default 4, the size the standard asks for; less makes it harder to scan. */
  margin?: number;
  /** Colour of the dark modules. Default: the theme's ink, which stays dark in dark mode. */
  foreground?: string;
  /** Colour of the tile behind them. Default: the theme's light surface, which stays light in dark mode. */
  background?: string;
  /** Centre mark: a monogram (a short string), an SVG icon, or an <img>. Forces level H and clears the modules under it. */
  mark?: ReactNode;
  /** Width of the cleared centre as a share of the code, 0.15 to 0.27. Default 0.22. */
  markSize?: number;
  /** Name read by screen readers. Default "QR code: <value>". */
  label?: string;
  /** Text under the code, such as the link it opens. */
  caption?: ReactNode;
  /** Buttons under the code: true for all three, or a list. Default none. */
  actions?: boolean | QRCodeAction[];
  /** File name for downloads, without the extension. Default "qr-code". */
  filename?: string;
  /** Shown when value is empty. Default "Nothing to encode yet." */
  empty?: ReactNode;
}

/** Bytes of text the largest code (version 40) holds at each level. */
const MAX_BYTES: Record<QRCodeLevel, number> = { L: 2953, M: 2331, Q: 1663, H: 1273 };
const ALL_ACTIONS: QRCodeAction[] = ["copy", "png", "svg"];
const nf = new Intl.NumberFormat("en-US");

const icon = {
  copy: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.8" />
      <path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  ),
  download: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 2.5v7.5M4.75 6.75 8 10l3.25-3.25M3 13.25h10" />
    </svg>
  ),
  qr: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="3.5" width="6" height="6" rx="1.2" />
      <rect x="14.5" y="3.5" width="6" height="6" rx="1.2" />
      <rect x="3.5" y="14.5" width="6" height="6" rx="1.2" />
      <path d="M14.5 14.5h2.5v2.5h-2.5zM18 18h2.5v2.5H18zM18 14.5h2.5M14.5 20.5H16" />
    </svg>
  ),
  alert: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.3 4.2 2.9 17.1A2 2 0 0 0 4.6 20h14.8a2 2 0 0 0 1.7-2.9L13.7 4.2a2 2 0 0 0-3.4 0z" />
      <path d="M12 9.5v4M12 16.75v.01" />
    </svg>
  ),
};

/** Any CSS colour as #rrggbb (#rrggbbaa when translucent), so exported files read the same in every viewer. */
function toHex(color: string): string {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!ctx) return color;
  ctx.canvas.width = ctx.canvas.height = 1;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  const hex = (n: number) => n.toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}${a < 255 ? hex(a) : ""}`;
}

/**
 * An <img> as a data URL with its rounded corners (rounded-full avatars stay round), or its address when the image is
 * cross-origin and the canvas refuses to read it.
 */
function imageHref(img: HTMLImageElement): string {
  try {
    // At least 512 px on the long side, so a small or vector image stays sharp in the 1,024 px PNG.
    const scale = Math.max(1, 512 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    const w = (canvas.width = Math.round(img.naturalWidth * scale));
    const h = (canvas.height = Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return img.currentSrc || img.src;
    const r = parseFloat(getComputedStyle(img).borderTopLeftRadius) || 0;
    if (r > 0 && img.clientWidth) {
      ctx.beginPath();
      ctx.roundRect(0, 0, w, h, Math.min((r / img.clientWidth) * w, w / 2, h / 2));
      ctx.clip();
    }
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL("image/png");
  } catch {
    return img.currentSrc || img.src;
  }
}

interface Rect {
  x: number;
  y: number;
  side: number;
}

/**
 * A standalone SVG file of what the box shows: the tile and modules in the colours they are drawn in now, and the
 * mark when it is an SVG icon (monograms are) or an <img>. `px` is the width of one module in the file.
 */
function exportSvg(box: HTMLElement, total: number, path: string, mark: Rect | null, px: number): string {
  const live = box.querySelector<SVGSVGElement>("svg[data-qr]");
  const tile = live?.querySelector("rect");
  const ink = live?.querySelector("path");
  const w = total * px;
  let body = `<rect width="${total}" height="${total}" fill="${tile ? toHex(getComputedStyle(tile).fill) : "#ffffff"}"/>`;
  body += `<path d="${path}" fill="${ink ? toHex(getComputedStyle(ink).fill) : "#000000"}"/>`;
  const slot = box.querySelector<HTMLElement>("[data-qr-mark]");
  const glyph = slot?.querySelector("svg");
  const img = slot?.querySelector("img");
  if (mark && glyph) {
    const clone = glyph.cloneNode(true) as SVGSVGElement;
    const from = [glyph, ...glyph.querySelectorAll("*")];
    const to = [clone, ...clone.querySelectorAll("*")];
    from.forEach((el, i) => {
      const out = to[i];
      const cs = getComputedStyle(el);
      for (const prop of ["fill", "stroke"] as const) {
        const v = cs[prop];
        if (v && v !== "none" && !v.startsWith("url(")) out.setAttribute(prop, toHex(v));
      }
      if (el.tagName.toLowerCase() === "text") {
        out.setAttribute("font-family", cs.fontFamily);
        out.setAttribute("font-weight", cs.fontWeight);
      }
      out.removeAttribute("class");
      out.removeAttribute("style");
    });
    if (!clone.getAttribute("viewBox")) clone.setAttribute("viewBox", `0 0 ${glyph.clientWidth || 24} ${glyph.clientHeight || 24}`);
    clone.setAttribute("x", String(mark.x));
    clone.setAttribute("y", String(mark.y));
    clone.setAttribute("width", String(mark.side));
    clone.setAttribute("height", String(mark.side));
    clone.removeAttribute("aria-hidden");
    body += new XMLSerializer().serializeToString(clone);
  } else if (mark && img?.complete && img.naturalWidth) {
    const href = imageHref(img).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
    body += `<image href="${href}" x="${mark.x}" y="${mark.y}" width="${mark.side}" height="${mark.side}" preserveAspectRatio="xMidYMid meet"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges">${body}</svg>`;
}

async function svgToPng(svg: string, width: number): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = width;
    canvas.getContext("2d")?.drawImage(img, 0, 0, width, width);
    const { promise, resolve, reject } = Promise.withResolvers<Blob>();
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG export failed"))), "image/png");
    return await promise;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A string mark drawn as SVG text, so it scales with the code and exports like an icon. */
function Monogram({ text }: { text: string }) {
  const chars = [...text].length;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <text x="50" y="52" textAnchor="middle" dominantBaseline="central" fontSize={Math.min(64, 150 / chars)} fontWeight={650} fill="currentColor" letterSpacing="-1">
        {text}
      </text>
    </svg>
  );
}

export function QRCode({
  value,
  level = "M",
  size = 160,
  margin = 4,
  foreground,
  background,
  mark,
  markSize = 0.22,
  label,
  caption,
  actions,
  filename = "qr-code",
  empty = "Nothing to encode yet.",
  className,
  style,
  ...rest
}: QRCodeProps) {
  const text = useDeferredValue(value);
  const hasMark = mark !== undefined && mark !== null && mark !== false && mark !== "";
  // A mark needs level H to rebuild what it covers, and at least version 5 (37 modules) so it has room to show.
  const code = useMemo(() => encodeQr(text, hasMark ? "H" : level, hasMark ? 5 : 1), [text, level, hasMark]);
  const quiet = Math.max(0, Math.round(margin));
  const boxRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState<"done" | "failed" | null>(null);
  const [announce, setAnnounce] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const drawn = useMemo(() => {
    if (code.status !== "ok") return null;
    const hole = hasMark ? markHole(code.size, Math.max(0.15, markSize)) : undefined;
    const total = code.size + quiet * 2;
    // The mark sits half a module inside the cleared square, so a light ring always separates it from the modules.
    const markRect = hole ? { x: hole.x + quiet + 0.5, y: hole.y + quiet + 0.5, side: hole.side - 1 } : null;
    return { total, path: qrPath(code.size, code.dark, quiet, hole), markRect };
  }, [code, quiet, hasMark, markSize]);

  // Draw every module the same whole number of device pixels wide, starting on a device pixel: crisp edges at 4.3
  // px per module, or from a box at x = 736.03, draw some rows 4 px and some 5 px. See pixelFit for the rounding.
  const total = drawn?.total ?? 0;
  const [fit, setFit] = useState<{ width: number; dx: number; dy: number } | null>(null);
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box || !total) return;
    const measure = () => {
      const dpr = window.devicePixelRatio || 1;
      const r = box.getBoundingClientRect();
      const width = r.width * dpr;
      const px = pixelFit(width, total, quiet);
      if (!px) {
        setFit(null);
        return;
      }
      const drawnWidth = px * total;
      // Where the centred code starts, in device pixels, and the nudge onto the pixel grid.
      const left = r.left * dpr + (width - drawnWidth) / 2;
      const top = r.top * dpr + (width - drawnWidth) / 2;
      const next = { width: drawnWidth / dpr, dx: (Math.round(left) - left) / dpr, dy: (Math.round(top) - top) / dpr };
      setFit((prev) => (prev && prev.width === next.width && Math.abs(prev.dx - next.dx) < 0.01 && Math.abs(prev.dy - next.dy) < 0.01 ? prev : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    // Content above or beside the code can move it without resizing it.
    ro.observe(document.documentElement);
    // Browser zoom changes devicePixelRatio without resizing anything.
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [total, quiet]);

  const list = actions === true ? ALL_ACTIONS : actions || [];
  const ready = !!drawn;
  const name = label ?? `QR code: ${value.length > 120 ? `${value.slice(0, 117)}…` : value}`;
  // Round the tile no more than 60% of the quiet zone left in view, so a corner never reaches a finder pattern.
  const radius = drawn && code.status === "ok" ? Math.min(10, (0.6 * (size - (code.size * (fit?.width ?? size)) / drawn.total)) / 2) : 12;

  const flash = (state: "done" | "failed", message: string) => {
    setCopied(state);
    setAnnounce(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 1600);
  };

  const copy = async () => {
    try {
      await writeClipboard(value);
      flash("done", "Copied to the clipboard");
    } catch {
      flash("failed", "Could not copy: the browser blocked the clipboard");
    }
  };

  const download = async (format: "png" | "svg") => {
    const box = boxRef.current;
    if (!box || !drawn) return;
    try {
      if (format === "svg") {
        save(new Blob([exportSvg(box, drawn.total, drawn.path, drawn.markRect, 8)], { type: "image/svg+xml" }), `${filename}.svg`);
      } else {
        // Whole pixels per module keep every edge sharp; about 1,024 px wide.
        const px = Math.max(4, Math.ceil(1024 / drawn.total));
        save(await svgToPng(exportSvg(box, drawn.total, drawn.path, drawn.markRect, px), drawn.total * px), `${filename}.png`);
      }
      setAnnounce(`Saved ${filename}.${format}`);
    } catch {
      setAnnounce(`Could not save the ${format.toUpperCase()} file`);
    }
  };

  const vars: CSSProperties = {
    ...(foreground ? { ["--su-qr-ink" as string]: foreground } : null),
    ...(background ? { ["--su-qr-tile" as string]: background } : null),
    ...style,
  };

  return (
    <figure
      data-slot="qr-code"
      data-state={code.status}
      data-level={code.status === "ok" ? code.level : undefined}
      data-version={code.status === "ok" ? code.version : undefined}
      // Scanners need dark modules on a light tile, so dark mode swaps the two tokens instead of inverting the code.
      className={cn(
        "m-0 inline-flex max-w-full flex-col items-center gap-3 align-top",
        "[--su-qr-ink:var(--foreground)] [--su-qr-tile:var(--background)] dark:[--su-qr-ink:var(--background)] dark:[--su-qr-tile:var(--foreground)]",
        className,
      )}
      style={vars}
      {...rest}
    >
      {drawn ? (
        <div
          ref={boxRef}
          className="relative aspect-square max-w-full overflow-hidden bg-(--su-qr-tile) shadow-[0_0_0_1px_var(--border)]"
          style={{ width: size, borderRadius: radius }}
        >
          <div
            className="absolute top-1/2 left-1/2 aspect-square"
            style={{ width: fit ? fit.width : "100%", transform: `translate(calc(-50% + ${fit?.dx ?? 0}px), calc(-50% + ${fit?.dy ?? 0}px))` }}
          >
            <svg data-qr role="img" aria-label={name} viewBox={`0 0 ${drawn.total} ${drawn.total}`} shapeRendering="crispEdges" className="block size-full">
              <rect width={drawn.total} height={drawn.total} className="fill-(--su-qr-tile)" />
              <path d={drawn.path} className="fill-(--su-qr-ink)" />
            </svg>
            {drawn.markRect && (
              <div
                data-qr-mark
                aria-hidden="true"
                className="absolute grid place-items-center overflow-hidden text-(--su-qr-ink) [&>img]:size-full [&>img]:object-contain [&>svg]:size-full"
                style={{
                  left: `${(drawn.markRect.x / drawn.total) * 100}%`,
                  top: `${(drawn.markRect.y / drawn.total) * 100}%`,
                  width: `${(drawn.markRect.side / drawn.total) * 100}%`,
                  height: `${(drawn.markRect.side / drawn.total) * 100}%`,
                }}
              >
                {typeof mark === "string" || typeof mark === "number" ? <Monogram text={String(mark)} /> : mark}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div
          role={code.status === "too-long" ? "alert" : undefined}
          className="grid max-w-full place-content-center justify-items-center gap-2 rounded-[12px] border border-dashed border-border bg-[color-mix(in_srgb,var(--foreground)_2%,transparent)] p-4 text-center"
          style={{ width: size, minHeight: size }}
        >
          {code.status === "too-long" ? (
            <>
              <span className="size-5 text-red-600 dark:text-red-400 [&>svg]:size-full">{icon.alert}</span>
              <span className="text-[13px] leading-snug font-medium text-foreground">Too long for a QR code</span>
              <span className="text-[12px] leading-snug text-balance text-muted-foreground">
                {nf.format(code.bytes)} bytes; level {hasMark ? "H" : level} holds up to {nf.format(MAX_BYTES[hasMark ? "H" : level])}.
              </span>
            </>
          ) : (
            <>
              <span className="size-5 text-muted-foreground [&>svg]:size-full">{icon.qr}</span>
              <span className="text-[12.5px] leading-snug text-balance text-muted-foreground">{empty}</span>
            </>
          )}
        </div>
      )}
      {caption !== undefined && caption !== null && (
        <figcaption className="max-w-full text-center text-[12.5px] leading-snug text-balance text-muted-foreground [overflow-wrap:anywhere]" style={{ width: size }}>
          {caption}
        </figcaption>
      )}
      {list.length > 0 && (
        <div className="flex max-w-full flex-wrap justify-center gap-1.5">
          {list.includes("copy") && (
            <Button size="sm" variant="secondary" icon={copied === "done" ? icon.check : icon.copy} disabled={!value} onClick={copy}>
              {copied === "done" ? "Copied" : copied === "failed" ? "Blocked" : "Copy"}
            </Button>
          )}
          {list.includes("png") && (
            <Button size="sm" variant="secondary" icon={icon.download} disabled={!ready} aria-label={`Download PNG: ${filename}.png`} onClick={() => download("png")}>
              PNG
            </Button>
          )}
          {list.includes("svg") && (
            <Button size="sm" variant="secondary" icon={icon.download} disabled={!ready} aria-label={`Download SVG: ${filename}.svg`} onClick={() => download("svg")}>
              SVG
            </Button>
          )}
        </div>
      )}
      {list.length > 0 && (
        <span className="sr-only" aria-live="polite">
          {announce}
        </span>
      )}
    </figure>
  );
}
