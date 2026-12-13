import { useSyncExternalStore } from "react";

/* Browser state the site header and pages read, each through useSyncExternalStore so the server HTML and the first
 * client render agree (the server snapshot), then follow the real value. */

function subscribeTheme(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
}
const subscribeNever = () => () => {};

/** The site theme: the `dark` class on <html> (set before paint by the layout's theme script) is the source of truth. */
export function useSiteTheme() {
  return useSyncExternalStore(subscribeTheme, () => (document.documentElement.classList.contains("dark") ? ("dark" as const) : ("light" as const)), () => "light" as const);
}

/** Sets the theme and remembers it (localStorage "theme", read by the layout's theme script). */
export function setSiteTheme(value: "light" | "dark") {
  document.documentElement.classList.toggle("dark", value === "dark");
  try {
    localStorage.setItem("theme", value);
  } catch {
    /* not remembered */
  }
}

/** False in the server HTML and the first client render, true once hydrated. */
export function useHydrated() {
  return useSyncExternalStore(subscribeNever, () => true, () => false);
}

/** Apple keyboards say ⌘ where others say Ctrl. The server HTML says Ctrl; a Mac switches right after hydration. */
export function useIsMac() {
  return useSyncExternalStore(subscribeNever, () => /mac|iphone|ipad/i.test(navigator.userAgent), () => false);
}
