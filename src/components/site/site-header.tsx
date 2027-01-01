"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { AuthUserMenu } from "@/components/auth/auth-user-menu";
import { NextLink } from "@/components/docs/next-link";
import { LibraryFind } from "@/components/docs/library/library-find";
import { KITS_LIVE } from "@/content/kits.generated";
import { START_HREF } from "@/lib/kit-paths";
import { REPO_URL } from "@/lib/site";
import { GithubIcon, Mark } from "./brand";
import { setSiteTheme, useIsMac } from "./client-hooks";
import { Icon } from "./icons";
import { LibraryMenu } from "./library-menu";
import { usePickCount } from "./pick-count";
import type { SiteNav } from "./site-nav";
import { ALL_TEMPLATES_HREF } from "./site-links";
import { preloadSearch } from "./site-search";

export type Place = "library" | "templates" | "kits" | "docs" | "news" | undefined;

export const PLACES: { id: Exclude<Place, undefined>; label: string; href: string }[] = [
  { id: "library", label: "Library", href: "/docs/gallery" },
  { id: "templates", label: "Templates", href: ALL_TEMPLATES_HREF },
  ...(KITS_LIVE ? [{ id: "kits" as const, label: "Kits", href: START_HREF }] : []),
  { id: "docs", label: "Docs", href: "/docs/introduction" },
  { id: "news", label: "What’s new", href: "/docs/whats-new" },
];

/** Which of the five places an address belongs to. */
export function placeOf(pathname: string, nav: SiteNav | undefined): Place {
  const path = pathname.replace(/\/+$/, "");
  if (path === "/docs/whats-new") return "news";
  if (path === ALL_TEMPLATES_HREF || path.startsWith(`${ALL_TEMPLATES_HREF}/`)) return "templates";
  if (path === START_HREF || path === "/kits" || path.startsWith("/kits/")) return "kits";
  if (path === "/flows" || path.startsWith("/flows/")) return "library";
  if (!path.startsWith("/docs")) return undefined;
  const slug = path.slice("/docs/".length);
  if (slug.startsWith("template-") || nav?.templates.includes(slug)) return "templates";
  if (!slug || nav?.docs.some((d) => d.href === path) || /^group\/(docs|getting-started|foundations|integrations)$/.test(slug)) return "docs";
  return "library";
}

/** The theme switch: both icons are in the HTML and the theme shows one, so it is right from the first paint. */
export const ThemeButton = ({ className = "site-ib" }: { className?: string }) => (
  <button type="button" aria-label="Switch between light and dark" data-tip="Light or dark" className={className} onClick={() => setSiteTheme(document.documentElement.classList.contains("dark") ? "light" : "dark")}>
    <span className="dark:hidden">
      <Icon name="moon" />
    </span>
    <span className="hidden dark:block">
      <Icon name="sun" />
    </span>
  </button>
);

/**
 * The site's one header: logo, the five places, the search, theme, GitHub, account, Saved, Get started; on a phone
 * and a tablet the logo, search, Saved and menu. The same places on every page. It takes the colour of the stage under it
 * (HeadGround). Library opens an index of every category.
 */
export function SiteHeader({ nav, here, onSearch, onMenu, onPicks }: { /** Absent on the root 404 until the search index is there. */ nav?: SiteNav; /** The address, or "" where there is no page. */ here: string; onSearch: () => void; onMenu: () => void; onPicks: () => void }) {
  const pathname = usePathname();
  const place = placeOf(here, nav);
  const mac = useIsMac();
  const picks = usePickCount(nav?.release?.version);
  const [open, setOpen] = useState(false);
  const caret = useRef<HTMLButtonElement>(null);
  const head = useRef<HTMLElement>(null);
  const menuId = useId();
  // Opening another page closes the index.
  const [at, setAt] = useState(pathname);
  if (at !== pathname) {
    setAt(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => e.target instanceof Node && !head.current?.contains(e.target) && setOpen(false);
    const key = (e: KeyboardEvent) => {
      const first = head.current?.querySelector<HTMLElement>(".site-library a");
      if (e.key === "Escape") {
        setOpen(false);
        caret.current?.focus();
      } else if (document.activeElement === caret.current && (e.key === "ArrowDown" || (e.key === "Tab" && !e.shiftKey))) {
        // The index stands at the end of the header; the keyboard goes into it straight from its button, and back.
        e.preventDefault();
        first?.focus();
      } else if (e.key === "Tab" && e.shiftKey && first && document.activeElement === first) {
        e.preventDefault();
        caret.current?.focus();
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  const total = nav ? nav.total.toLocaleString("en") : null;
  // On the library's pages the field filters the wall in place; on a phone the glass opens the search as everywhere.
  // `here` is empty on a wrong address, which has nothing to filter.
  const path = here.replace(/\/+$/, "");
  const filters = path === "/docs/gallery" || (path.startsWith("/docs/group/") && place !== "docs");
  const shelf = filters ? nav?.parts.flatMap((p) => [p, ...p.categories]).find((c) => c.href === path || path === `/docs/group/${c.label.toLowerCase()}`)?.label : undefined;

  return (
    // A pointer or focus anywhere in the header fetches the search, so it opens at once.
    <header ref={head} className={`site-head site site-g site-plain`} onPointerOver={preloadSearch} onFocus={preloadSearch}>
      <div>
        <NextLink href="/" aria-label="some-uiux, home" className="site-logo">
          <Mark />
        </NextLink>
        <nav aria-label="Main" className="site-nav">
          {PLACES.map((p) => (
            <span key={p.id}>
              {p.id === "library" && nav ? (
                // One target: the index, whose first line leads to everything.
                <button ref={caret} type="button" aria-expanded={open} aria-controls={menuId} aria-current={place === p.id ? "true" : undefined} className="site-caret" onClick={() => setOpen((o) => !o)}>
                  {p.label}
                  <Icon name="down" />
                </button>
              ) : (
                <NextLink href={p.href} aria-current={place === p.id ? "page" : undefined}>
                  {p.label}
                </NextLink>
              )}
            </span>
          ))}
        </nav>
        {filters && <LibraryFind label={`Search ${path === "/docs/gallery" && total ? `${total} things` : `in ${shelf ?? "this category"}`}`} />}
        <button type="button" onClick={onSearch} className={filters ? "site-find lib-glass" : "site-find"} aria-label={`Search${total ? ` ${total} things` : ""}, ${mac ? "⌘ K" : "Ctrl K"}`}>
          <Icon name="search" />
          <span>{total ? `Search ${total} things` : "Search"}</span>
          <kbd aria-hidden="true" className="site-kbd">{mac ? "⌘ K" : "Ctrl K"}</kbd>
        </button>
        <div className="site-tools">
          <span data-wide="">
            <ThemeButton />
          </span>
          <a data-wide="" data-roomy="" href={REPO_URL} target="_blank" rel="noopener noreferrer" aria-label="some-uiux on GitHub" data-tip="GitHub" className="site-ib [&_svg]:size-[18px]">
            <GithubIcon />
          </a>
          <AuthUserMenu className="size-11" />
          <button type="button" className="site-ib site-keep" aria-haspopup="dialog" onClick={onPicks} aria-label={`Saved, ${picks ? `${picks} ${picks === 1 ? "thing" : "things"}` : "nothing yet"}`} data-tip="What you saved">
            <Icon name="save" />
            <span aria-hidden="true">Saved</span>
            {/* Its place is kept, so the first thing saved moves nothing. */}
            <span aria-hidden="true" className="site-count">
              {picks > 0 && picks}
            </span>
          </button>
          <NextLink data-wide="" href="/docs/installation" className="site-btn">
            Get started
          </NextLink>
          <button data-narrow="" type="button" className="site-ib" aria-label="Menu" aria-haspopup="dialog" onClick={onMenu}>
            <Icon name="menu" />
          </button>
        </div>
      </div>
      <div id={menuId} hidden={!open} style={{ display: "contents" }}>
        {open && nav && <LibraryMenu nav={nav} here={pathname} />}
      </div>
    </header>
  );
}
