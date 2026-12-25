"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChoiceGroup, FOCUS } from "@/components/docs/gallery-controls";
import { buttonClass } from "@/components/ui/some-uiux/button";
import { useSiteTheme } from "@/components/site/client-hooks";
import type { KitMode } from "@/content/kits";
import { hit } from "@/lib/hits";
import { kitFramePath, kitItem, looksOffUrl } from "@/lib/kit-paths";
import { cn } from "@/lib/utils";
import { KitPicture } from "./kit-picture";

type Device = "desktop" | "phone";
const WIDTH: Record<Device, number> = { desktop: 1280, phone: 390 };

const PHONE = "(max-width: 639.98px)";
function onPhoneChange(changed: () => void) {
  const phone = matchMedia(PHONE);
  phone.addEventListener("change", changed);
  return () => phone.removeEventListener("change", changed);
}

/** The page itself in a frame as wide as the device, scaled down to fit a narrower box. */
function LiveFrame({ src, title, width }: { src: string; title: string; width: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number }>();
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = size ? Math.min(1, size.w / width) : 1;
  return (
    <div ref={box} className="absolute inset-0 overflow-hidden">
      {size && <iframe src={src} title={title} className="mx-auto block origin-top-left border-0 bg-background" style={{ width, height: size.h / scale, ...(scale < 1 ? { scale: String(scale), margin: 0 } : {}) }} />}
    </div>
  );
}

/**
 * A kit's screens as their checked pictures, whole and scrolling; "Load live preview" puts the running page in their
 * place. A kit without checked pictures (a draft) is always live. Until a device is chosen a phone shows the phone's.
 */
export function KitPreview({ id, name, screens, modes, mode, onMode, preset, pictures }: { id: string; name: string; screens: { id: string; title: string }[]; modes: KitMode[]; /** Undefined: the site's theme. */ mode: KitMode | undefined; onMode: (mode: KitMode) => void; preset?: string; pictures: boolean }) {
  const [screen, setScreen] = useState(screens[0].id);
  const [device, setDevice] = useState<Device>();
  const small = useSyncExternalStore(onPhoneChange, () => matchMedia(PHONE).matches, () => false);
  const theme = useSiteTheme();
  const [loaded, setLoaded] = useState(false);
  const live = loaded || !pictures;
  const shownDevice = device ?? (small ? "phone" : "desktop");
  const shownMode = mode ?? (modes.includes(theme) ? theme : modes[0]);
  const title = screens.find((s) => s.id === screen)!.title;
  const src = kitFramePath(id, screen, shownMode, preset);
  return (
    <section aria-label={`Preview of ${name}`} className="flex min-w-0 flex-col gap-2.5">
      <div className="overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_18px_40px_-28px_rgb(0_0_0/0.3)]">
        <div className="flex flex-wrap items-center gap-2 border-b p-2.5">
          {screens.length > 1 && <ChoiceGroup label="Screen" choices={screens.map((s) => ({ value: s.id, label: s.title }))} value={screen} fallback={screen} onChange={setScreen} />}
          <ChoiceGroup<Device>
            label="Device"
            choices={[
              { value: "desktop", label: "Desktop" },
              { value: "phone", label: "Phone" },
            ]}
            value={shownDevice}
            fallback={shownDevice}
            onChange={setDevice}
          />
          {modes.length > 1 && <ChoiceGroup<KitMode> label="Theme" choices={modes.map((m) => ({ value: m, label: m === "dark" ? "Dark" : "Light" }))} value={shownMode} fallback={shownMode} onChange={onMode} />}
        </div>
        <div className="relative h-[clamp(420px,72dvh,860px)] bg-muted/50">
          {live ? (
            <LiveFrame key={src + shownDevice} src={src} title={`${name}, ${title}, live`} width={WIDTH[shownDevice]} />
          ) : (
            // Scrolls, so it takes the keyboard's focus.
            <div key={screen + shownDevice} tabIndex={0} role="region" aria-label={`Checked picture of ${title}, scrollable`} className="absolute inset-0 overflow-y-auto overscroll-y-contain outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
              <div className={cn("mx-auto", device === "phone" ? "max-w-[390px]" : "max-w-[1280px]")}>
                <KitPicture id={id} screen={screen} width={device && (device === "phone" ? 390 : 1280)} mode={modes.length > 1 ? mode : modes[0]} preset={preset} alt={`${name}, ${title}: the checked picture of the whole page`} first />
              </div>
            </div>
          )}
          {pictures && (
            <button type="button" onClick={() => setLoaded(!loaded)} className={buttonClass("secondary", "sm", false, "absolute bottom-3 left-1/2 -translate-x-1/2 shadow-[0_8px_24px_-10px_rgb(0_0_0/0.45)] pointer-coarse:h-11")}>
              {loaded ? "Back to the checked picture" : "Load live preview"}
            </button>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 text-[13px] text-muted-foreground">
        <p>
          Does something look off?{" "}
          <a href={looksOffUrl(name, shownMode, WIDTH[shownDevice])} onClick={() => hit({ type: "kit_report", key: kitItem(id) })} target="_blank" rel="noopener noreferrer" className={cn("rounded-sm font-medium text-foreground underline underline-offset-4 hover:no-underline", FOCUS)}>
            Tell us
            <span className="sr-only"> (opens GitHub in a new tab)</span>
          </a>
        </p>
        <a href={src} target="_blank" rel="noopener" className={cn("inline-flex min-h-8 items-center gap-1.5 rounded-md font-medium text-foreground underline-offset-4 hover:underline pointer-coarse:min-h-11", FOCUS)}>
          Open the page
          <span className="sr-only"> ({title} of {name}, in a new tab)</span>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5 text-muted-foreground">
            <path d="M5.5 4.5h6v6M11.5 4.5l-7 7" />
          </svg>
        </a>
      </div>
    </section>
  );
}
