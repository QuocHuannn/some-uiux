"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { useSiteTheme } from "@/components/site/client-hooks";
import { Icon } from "@/components/site/icons";
import type { KitMode } from "@/content/kits";
import { hit } from "@/lib/hits";
import { kitFramePath, kitItem, looksOffUrl } from "@/lib/kit-paths";
import { Choices } from "./choices";
import { KitPicture } from "./kit-picture";
import { KitShare } from "./kit-share";

type Device = "desktop" | "phone";

/** Below this the window is as wide as a phone, and shows the phone's page. */
const PHONE = "(max-width: 719.98px)";
function onPhoneChange(changed: () => void) {
  const phone = matchMedia(PHONE);
  phone.addEventListener("change", changed);
  return () => phone.removeEventListener("change", changed);
}

/** How long the page gets to draw itself after it has loaded, before it takes the picture's place, ms. */
const SETTLE = 500;

/**
 * The kit running: any of its screens, as wide as a desktop or a phone, light or dark. The checked picture stands there
 * first, at the same place and size; the page starts once the browser is idle and takes over. "Checked picture" brings the
 * picture back, whole and scrolling. A kit without checked pictures (a draft) is always live.
 */
export function KitWindow({ id, name, screens, screen, onScreen, modes, mode, onMode, preset, colours, pictures }: { id: string; name: string; screens: { id: string; title: string }[]; screen: string; onScreen: (id: string) => void; modes: KitMode[]; /** Undefined: the site's theme. */ mode: KitMode | undefined; onMode: (mode: KitMode) => void; preset?: string; /** The choice of its colours, when it has two. */ colours: ReactNode; pictures: boolean }) {
  const [asked, setAsked] = useState<Device>("desktop");
  const small = useSyncExternalStore(onPhoneChange, () => matchMedia(PHONE).matches, () => false);
  const theme = useSiteTheme();
  const [started, setStarted] = useState(false);
  const [still, setStill] = useState(false);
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

  const device = small ? "phone" : asked;
  const shownMode = mode ?? (modes.includes(theme) ? theme : modes[0]);
  const title = screens.find((s) => s.id === screen)!.title;
  const src = kitFramePath(id, screen, shownMode, preset);
  const key = `${src} ${device} ${run}`;
  const live = !still && (started || woken || !pictures);
  return (
    <>
      <div className="site-tools kit-tools">
        <div className="kit-slide">
          {screens.length > 1 && <Choices label="Screen" choices={screens.map((s) => ({ value: s.id, label: s.title }))} value={screen} onChange={onScreen} />}
          {modes.length > 1 && <Choices<KitMode> label="Theme" choices={modes.map((m) => ({ value: m, label: m === "dark" ? "Dark" : "Light" }))} value={shownMode} onChange={onMode} />}
          {colours}
          {/* Last, so that the row starts the same on a phone, which has no such choice. */}
          <Choices<Device>
            label="Width"
            choices={[
              { value: "desktop", label: "Desktop" },
              { value: "phone", label: "Phone" },
            ]}
            value={asked}
            onChange={setAsked}
            className="max-[719px]:hidden!"
          />
        </div>
        <span className="flex flex-none">
          <button type="button" className="site-ib" aria-label="Start the page again" title="Start again" onClick={() => setRun((r) => r + 1)}>
            <Icon name="again" />
          </button>
          <a href={src} target="_blank" rel="noopener" className="site-ib" aria-label={`Open the page (${title} of ${name}) in a new tab`} title="Open in a new tab">
            <Icon name="out" />
          </a>
        </span>
      </div>
      <div className="site-window kit-window" data-phone={device === "phone" && !small ? "" : undefined} data-live={live && ready === key ? "" : undefined} style={{ "--kit-w": 1280 } as CSSProperties}>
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
              if (!e.currentTarget.contentDocument) return;
              settle.current = window.setTimeout(() => setReady(key), SETTLE);
            }}
          />
        )}
        {pictures && (
          // As the checked picture it scrolls, so it takes the keyboard's focus.
          <div key={screen + device} className="kit-poster" data-still={still ? "" : undefined} {...(still ? { tabIndex: 0, role: "region", "aria-label": `Checked picture of ${title}, scrollable` } : { "aria-hidden": true })}>
            <KitPicture id={id} screen={screen} width={device === "phone" && !small ? 390 : undefined} mode={modes.length > 1 ? mode : modes[0]} preset={preset} alt={still ? `${name}, ${title}: the checked picture of the whole page` : ""} first />
          </div>
        )}
        {!woken && !still && (
          <button
            type="button"
            className="site-wake"
            onClick={() => {
              setWoken(true);
              frame.current?.focus();
            }}
          >
            <span>
              <Icon name="pointer" />
              Use it here
            </span>
          </button>
        )}
      </div>
      <div className="kit-under">
        {pictures && (
          <button type="button" aria-pressed={still} onClick={() => setStill(!still)}>
            {still ? "Back to the running page" : "Show the checked picture"}
          </button>
        )}
        <KitShare id={id} name={name} />
        <p>
          Does something look off?{" "}
          <a href={looksOffUrl(name, shownMode, device === "phone" ? 390 : 1280)} onClick={() => hit({ type: "kit_report", key: kitItem(id) })} target="_blank" rel="noopener noreferrer">
            Tell us
            <span className="sr-only"> (opens GitHub in a new tab)</span>
          </a>
        </p>
      </div>
    </>
  );
}
