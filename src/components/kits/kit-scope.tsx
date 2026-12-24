"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { findPreset, THEME_PRESETS, themeVars } from "@/components/ui/some-uiux/theme-customizer/theme-presets";
import type { Kit, KitMode } from "@/content/kits";

/** useLayoutEffect in the browser; the server, which has no layout, would warn about it. */
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Tells when the page's `dark` class changes. */
function onModeChange(changed: () => void) {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => observer.disconnect();
}
const never = () => () => {};

/*
 * `font-sans` and `font-mono` are written into the site's utilities as plain font names, so a variable on the scope does
 * not reach them; in a project that installed the kit they read the variables these rules read.
 */
const FONT_RULES = `[data-su-kit], [data-su-kit] .font-sans { font-family: var(--su-kit-sans); }
:where([data-su-kit] :is(code, kbd, samp, pre)), [data-su-kit] .font-mono { font-family: var(--su-kit-mono, ui-monospace, monospace); }`;

export interface KitScopeProps {
  kit: Pick<Kit, "preset" | "altPresets" | "bestMode" | "modes" | "tokens">;
  /** font-family values; `heading` only when it is not the body's. */
  fonts: { sans: string; heading?: string; mono?: string };
  /** The hash of what the kit was built from (KIT_STATES), for kits-shoot to check. */
  build: string;
  children: ReactNode;
}

/**
 * A kit's theme and fonts around its page, the way an install writes them. ?theme= and ?preset= choose the mode and one
 * of the kit's presets, read after mount as the page is a static file; without ?theme= it follows the visitor's setting.
 * `data-su-kit-ready` appears once the theme is on and its fonts have loaded.
 */
export function KitScope({ kit, fonts, build, children }: KitScopeProps) {
  const root = useRef<HTMLDivElement>(null);
  const search = useSyncExternalStore(never, () => location.search, () => "");
  const pageMode = useSyncExternalStore<KitMode>(onModeChange, () => (document.documentElement.classList.contains("dark") ? "dark" : "light"), () => kit.bestMode);

  const params = new URLSearchParams(search);
  const askedMode = kit.modes.find((m) => m === params.get("theme"));
  const mode = askedMode ?? (kit.modes.includes(pageMode) ? pageMode : kit.bestMode);
  const preset = [kit.preset, ...(kit.altPresets ?? [])].find((p) => p === params.get("preset")) ?? kit.preset;

  const tokens = Object.entries({ ...kit.tokens?.theme, ...kit.tokens?.[mode] }).map(([name, value]) => [`--${name}`, value]);
  const vars: Record<string, string> = {
    ...themeVars(findPreset(THEME_PRESETS, preset), mode),
    ...Object.fromEntries(tokens),
    "--su-kit-sans": fonts.sans,
    ...(fonts.heading ? { "--font-heading": fonts.heading } : {}),
    ...(fonts.mono ? { "--su-kit-mono": fonts.mono } : {}),
  };
  const css = JSON.stringify(vars);

  // Also on <html>: dialogs, menus and tooltips render in <body>, outside the scope.
  useIsoLayoutEffect(() => {
    const html = document.documentElement;
    html.dataset.suKit = "";
    // Only when another mode was asked for: during hydration both still hold the server's guess, not the visitor's setting.
    if (mode !== pageMode) html.classList.toggle("dark", mode === "dark");
    html.style.colorScheme = mode;
    const entries = Object.entries(JSON.parse(css) as Record<string, string>);
    for (const [name, value] of entries) html.style.setProperty(name, value);
    return () => {
      delete html.dataset.suKit;
      html.style.colorScheme = "";
      for (const [name] of entries) html.style.removeProperty(name);
    };
  }, [css, mode, pageMode]);

  useEffect(() => {
    const el = root.current;
    let current = true;
    // Laying the page out is what asks for the fonts, so `ready` waits for the ones this theme uses.
    void el?.offsetHeight;
    void document.fonts.ready.then(() => {
      if (current) el?.setAttribute("data-su-kit-ready", "");
    });
    return () => {
      current = false;
      el?.removeAttribute("data-su-kit-ready");
    };
  }, [css, mode]);

  return (
    <div ref={root} data-su-kit="" data-su-kit-build={build} className="min-h-dvh bg-background text-foreground" style={{ ...vars, colorScheme: mode } as CSSProperties}>
      <style>{FONT_RULES}</style>
      {children}
    </div>
  );
}
