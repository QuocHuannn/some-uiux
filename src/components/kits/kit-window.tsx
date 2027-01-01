"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSiteTheme } from "@/components/site/client-hooks";
import { Choices, TakeHead, Tool, type TakeHeadProps } from "@/components/site/take-head";
import type { KitMode } from "@/content/kits";
import { clickThrough } from "@/lib/click-through";
import { hit } from "@/lib/hits";
import { kitFramePath, kitItem, looksOffUrl } from "@/lib/kit-paths";
import { KitPicture } from "./kit-picture";
import { KitShare } from "./kit-share";

/** How long the page gets to draw itself once its theme and fonts are there, before it takes the picture's place, ms. */
const SETTLE = 400;

/**
 * The first screen of a kit: its head, its screens and colours to choose from, and the chosen one running at its real size in
 * a window as wide as the page. The checked picture stands there until it runs. The first press works inside it; until then the
 * page scrolls past the window, and again once the mouse is elsewhere. A finger has "Scroll inside" for that. A kit without checked pictures (a draft) has none to show.
 */
export function KitWindow({ id, name, head, screens, modes, mode: asked, best, onMode, preset, colours, pages, pictures }: { id: string; name: string; head: Omit<TakeHeadProps, "examples" | "tools" | "children">; screens: { id: string; title: string }[]; modes: KitMode[]; /** Undefined: the site's theme, or the dark for a kit made for it. */ mode: KitMode | undefined; best: KitMode; onMode: (mode: KitMode) => void; preset?: string; /** The choice of its colours, when it has two. */ colours: ReactNode; /** Its page's colour in each theme. */ pages: Record<KitMode, string>; pictures: boolean }) {
  const [screen, setScreen] = useState(screens[0].id);
  const [phone, setPhone] = useState(false);
  const theme = useSiteTheme();
  const [started, setStarted] = useState(false);
  const [woken, setWoken] = useState(false);
  const [run, setRun] = useState(0);
  const [ready, setReady] = useState("");
  const settle = useRef(0);
  const frame = useRef<HTMLIFrameElement>(null);

  // Once this page is idle: the kit is a page of its own and must not compete with this one. Not at all with data saving on.
  useEffect(() => {
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const h = idle(() => setStarted(true), { timeout: 1500 });
    return () => cancel(h);
  }, []);
  useEffect(() => () => window.clearTimeout(settle.current), []);

  const mode = asked ?? (best === "dark" ? best : undefined);
  const shownMode = mode ?? (modes.includes(theme) ? theme : modes[0]);
  const title = screens.find((s) => s.id === screen)!.title;
  const src = kitFramePath(id, screen, shownMode, preset);
  const key = `${src} ${phone} ${run}`;
  const live = started || woken || !pictures;
  // Once the pointer is elsewhere the page scrolls past the window again. Not the window's own "leave": WebKit does not tell it
  // when the pointer comes out of the frame.
  useEffect(() => {
    if (!woken) return;
    const on = (e: PointerEvent) => e.pointerType === "mouse" && e.target instanceof Element && !e.target.closest(".kit-window, .site-top-tools") && setWoken(false);
    document.addEventListener("pointermove", on);
    return () => document.removeEventListener("pointermove", on);
  }, [woken]);
  return (
    <TakeHead
      {...head}
      examples={
        (screens.length > 1 || colours) && (
          <div className="kit-choices">
            {screens.length > 1 && <Choices label="Screen" items={screens} value={screen} onChange={setScreen} />}
            {colours}
          </div>
        )
      }
      tools={
        <>
          {/* A mouse needs no such button: its first press already works inside (the sheet below). */}
          <Tool
            icon="pointer"
            label="Scroll inside"
            hint="Scroll and press inside the page"
            on={woken}
            onClick={() => {
              setWoken(!woken);
              if (!woken) frame.current?.focus();
            }}
            className="hidden! pointer-coarse:inline-flex!"
          />
          <Tool icon="phone" label="Phone width" on={phone} onClick={() => setPhone(!phone)} className="max-[719px]:hidden!" />
          {modes.length > 1 && <Tool icon="sun" label="Other theme" hint="Light or dark, for the kit only" on={shownMode !== theme} onClick={() => onMode(shownMode === "dark" ? "light" : "dark")} />}
          <Tool icon="again" label="Restart" onClick={() => setRun((r) => r + 1)} />
          <Tool icon="out" label="Full page" hint="The page alone, in a new tab" href={src} />
        </>
      }
    >
      <div className="kit-window" data-phone={phone ? "" : undefined} data-live={live && ready === key ? "" : undefined} style={{ background: pages[shownMode] }}>
        {live && (
          <iframe
            key={key}
            ref={frame}
            src={src}
            title={`${name}, ${title}, running`}
            tabIndex={woken ? 0 : -1}
            onLoad={(e) => {
              window.clearTimeout(settle.current);
              // Offline this is the browser's own error page, which cannot be read: the picture stays.
              const page = e.currentTarget.contentDocument;
              if (!page) return;
              // KitScope sets the mark; loaded is not drawn yet.
              const look = () => {
                const drawn = page.querySelector("[data-su-kit-ready]");
                settle.current = window.setTimeout(drawn ? () => setReady(key) : look, drawn ? SETTLE : 120);
              };
              look();
            }}
          />
        )}
        {pictures && (
          <div key={`${screen} ${phone}`} className="kit-poster" aria-hidden="true">
            <KitPicture id={id} screen={screen} width={phone ? 390 : undefined} mode={modes.length > 1 ? mode : modes[0]} preset={preset} alt="" first />
          </div>
        )}
        {ready === key && !woken && (
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            className="kit-wake"
            onClick={(e) => {
              const inner = frame.current!.getBoundingClientRect();
              setWoken(true);
              clickThrough(frame.current!, e.clientX - inner.left, e.clientY - inner.top);
            }}
          />
        )}
      </div>
      <div className="kit-under">
        <KitShare id={id} name={name} />
        <span>
          Does something look off?{" "}
          <a href={looksOffUrl(name, shownMode, phone ? 390 : 1280)} onClick={() => hit({ type: "kit_report", key: kitItem(id) })} target="_blank" rel="noopener noreferrer">
            Tell us
            <span className="sr-only"> (opens GitHub in a new tab)</span>
          </a>
        </span>
      </div>
    </TakeHead>
  );
}
