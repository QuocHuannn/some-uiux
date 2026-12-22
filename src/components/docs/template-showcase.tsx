"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { PreviewTheme } from "@/components/ui/some-uiux/blocks/docs/docs-preview";
import type { PreviewViewport } from "@/components/ui/some-uiux/blocks/docs/docs-utils";
import { useHydrated, useSiteTheme } from "@/components/site/client-hooks";
import { cn } from "@/lib/some-uiux/utils";
import { thumbUrl } from "@/lib/thumbs";
import { ExampleCard } from "./example-card";

/** The showcase height: most of the window, never so short a dashboard cramps nor so tall it hides what follows. */
const SHOWCASE_H = "clamp(520px, 78dvh, 980px)";

/**
 * One theme's picture of the template (`/thumbs/<slug>/0-<theme>-sm.webp`). A build without pictures (the dev server)
 * draws a small wordless page in that theme's colours instead, so the choice still reads and nothing shows broken.
 */
function ThemePicture({ slug, theme }: { slug: string; theme: PreviewTheme }) {
  const [failed, setFailed] = useState(false);
  const dark = theme === "dark";
  return (
    <span aria-hidden="true" className={cn("relative block aspect-[16/10] w-16 overflow-hidden rounded-[6px] border", dark ? "bg-[#0b0b0d]" : "bg-white")}>
      {failed ? (
        <span className="absolute inset-0 flex gap-1 p-1.5">
          <span className={cn("w-1/4 rounded-[3px]", dark ? "bg-white/10" : "bg-black/[0.06]")} />
          <span className="flex flex-1 flex-col gap-1">
            <span className={cn("h-1.5 w-2/3 rounded-full", dark ? "bg-white/25" : "bg-black/15")} />
            <span className={cn("flex-1 rounded-[3px]", dark ? "bg-white/[0.07]" : "bg-black/[0.04]")} />
          </span>
        </span>
      ) : (
        // A static export has no image optimiser: the 720px WebP made for the site is the small file.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={(img) => {
            // It can fail before React attaches onError: check it on attach.
            if (img?.complete && img.currentSrc && !img.naturalWidth) setFailed(true);
          }}
          src={thumbUrl(`${slug}/0-${theme}-sm.webp`)}
          alt=""
          width={64}
          height={40}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="size-full object-cover object-top"
        />
      )}
    </span>
  );
}

const DEVICES: { value: PreviewViewport; label: string; icon: ReactNode }[] = [
  { value: "desktop", label: "Desktop", icon: <><rect x="1.5" y="2.5" width="13" height="8.5" rx="1.5" /><path d="M5.5 13.5h5M8 11v2.5" /></> },
  { value: "tablet", label: "Tablet", icon: <><rect x="2.5" y="1.75" width="11" height="12.5" rx="1.75" /><path d="M7.25 11.75h1.5" /></> },
  { value: "mobile", label: "Phone", icon: <><rect x="4.5" y="1.75" width="7" height="12.5" rx="1.75" /><path d="M7.25 11.75h1.5" /></> },
];

const chip =
  "inline-flex h-9 items-center gap-2 rounded-lg px-3 text-[13px] font-medium transition-[background-color,color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring pointer-coarse:h-11";

/**
 * A template's first screen: the live template at the full content width and most of the window's height, Light and
 * Dark pictures that switch the preview's theme, Desktop / Tablet / Phone widths, and a link that opens the template
 * alone in a new tab. These are the only controls for theme, width and new tab: the card's toolbar leaves them out.
 */
export function TemplateShowcase({ slug, title, code, flush, children }: { slug: string; title: string; code: string; flush?: boolean; children: ReactNode }) {
  const siteTheme = useSiteTheme();
  const hydrated = useHydrated();
  const [picked, setPicked] = useState<PreviewTheme | null>(null);
  // Follows the site until a picture is picked; before hydration nothing is marked, so server and client agree.
  const theme = picked ?? siteTheme;
  const [device, setDevice] = useState<PreviewViewport>("desktop");
  // The framed views (the other theme, Tablet, Phone) open at this height; the inline view sizes by --su-showcase-h.
  const [minHeight, setMinHeight] = useState<number | undefined>(undefined);
  useEffect(() => {
    const on = () => setMinHeight(Math.round(Math.min(980, Math.max(520, window.innerHeight * 0.78))));
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  return (
    <section aria-label={`${title} preview`} className="flex flex-col gap-3" style={{ "--su-showcase-h": SHOWCASE_H } as CSSProperties}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Preview theme" className="flex gap-2">
          {(["light", "dark"] as const).map((t) => {
            const on = hydrated && theme === t;
            return (
              <button
                key={t}
                type="button"
                aria-pressed={on}
                onClick={() => setPicked(t)}
                className={cn(
                  "group flex items-center gap-2.5 rounded-[10px] border bg-card p-1 pr-3.5 text-left text-[13px] font-medium capitalize transition-[box-shadow,background-color,color] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/50 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  on ? "shadow-[0_0_0_1.5px_var(--foreground)]" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <ThemePicture slug={slug} theme={t} />
                {t}
              </button>
            );
          })}
        </div>
        {/* Below sm the card always shows the full width, so the width choice would do nothing there. */}
        <div role="group" aria-label="Preview width" className="hidden gap-0.5 rounded-[10px] border bg-card p-0.5 sm:flex">
          {DEVICES.map((d) => {
            const on = hydrated && device === d.value;
            return (
              <button
                key={d.value}
                type="button"
                aria-pressed={on}
                onClick={() => setDevice(d.value)}
                className={cn(chip, "h-[38px] px-2.5", on ? "bg-muted text-foreground shadow-[inset_0_0_0_1px_var(--border)]" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground")}
              >
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
                  {d.icon}
                </svg>
                {/* On a tablet the icons alone, so the whole row fits on one line. */}
                <span className="max-lg:sr-only">{d.label}</span>
              </button>
            );
          })}
        </div>
        </div>
        <a
          href={`/preview/${slug}/0?theme=${hydrated ? theme : "light"}`}
          target="_blank"
          rel="noopener"
          // Below lg only the icon shows (the name stays for screen readers), so the link shares the theme pictures' row.
          className={cn(chip, "border bg-card hover:bg-muted max-lg:size-11 max-lg:justify-center max-lg:px-0")}
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
            <path d="M9.5 2.5h4v4M13.5 2.5 7.5 8.5M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3" />
          </svg>
          <span className="max-lg:sr-only">Open in new tab</span>
          <span className="sr-only">(opens a new tab)</span>
        </a>
      </div>
      <ExampleCard slug={slug} n={0} code={code} flush={flush} previewTheme={hydrated ? theme : undefined} onPreviewThemeChange={setPicked} minHeight={minHeight} viewport={device} ownControls={false} canvas="plain">
        {children}
      </ExampleCard>
    </section>
  );
}
