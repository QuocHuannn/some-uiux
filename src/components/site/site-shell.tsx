"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { SITE_FONT } from "./font";
import { explainFailure, retryable, useLazyPart } from "./lazy-part";
import { rememberPage } from "./recent-pages";
import { SearchOpener } from "./search-state";
import { SignInReturn } from "./sign-in-return";
import { SiteHeader } from "./site-header";
import type { SiteNav } from "./site-nav";
import { SiteSearch } from "./site-search";
import { Toast, toast } from "./toast";
import "./site.css";

/** What the early script leaves behind: call it to stop it listening; true when ⌘K was pressed meanwhile. */
declare global {
  interface Window {
    __suEarlySearch?: () => boolean;
  }
}

interface SiteActions {
  /** Opens the search, with a query typed in when given. */
  openSearch: (query?: string) => void;
  /** Opens the phone's menu; `tree` at the categories. */
  openMenu: (at?: { tree?: boolean }) => void;
  openPicks: () => void;
  /** Nothing is at this address (the 404 view): the header and the menu mark no place. */
  markLost: (path: string) => void;
}
const Actions = createContext<SiteActions>({ openSearch: () => {}, openMenu: () => {}, openPicks: () => {}, markLost: () => {} });
/** The frame's overlays, for a button in a page. */
export const useSite = () => useContext(Actions);

const loadPicks = retryable(() => import("./picks-sheet").then((m) => m.PicksSheet));
const loadMenu = retryable(() => import("./menu-sheet").then((m) => m.MenuSheet));

/**
 * The client half of SiteFrame: header, search, menu, the saved list and the message at the foot of the screen, around the
 * page. The menu, the saved list and the search are chunks of their own, fetched when first asked for.
 */
export function SiteShell({ nav, children }: { nav?: SiteNav; children: ReactNode }) {
  const pathname = usePathname();
  const [search, setSearch] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ tree: boolean } | null>(null);
  const [picks, setPicks] = useState(false);
  const [lost, setLost] = useState<string | null>(null);
  const here = lost === pathname ? "" : pathname;
  const Menu = useLazyPart(loadMenu, menu !== null);
  const Picks = useLazyPart(loadPicks, picks);

  const actions = useMemo<SiteActions>(
    () => ({
      openSearch: (query) => setSearch(query ?? ""),
      openMenu: (at) => setMenu({ tree: at?.tree ?? false }),
      openPicks: () => setPicks(true),
      markLost: setLost,
    }),
    [],
  );
  const onSearchChange = useCallback((open: boolean) => setSearch(open ? "" : null), []);

  // A sheet whose code could not be fetched says so, and the next press tries again.
  const failed = (menu !== null && Menu.failed) || (picks && Picks.failed) || null;
  useEffect(() => {
    if (!failed) return;
    const why = explainFailure(failed, "That", () => {});
    toast(why.text, failed === "updated" ? why : undefined);
    Menu.retry();
    Picks.retry();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the press is over: nothing stays half open
    setMenu(null);
    setPicks(false);
  }, [failed, Menu, Picks]);

  // SiteSearch is listening by now (a child's effects run first), so it gets an early ⌘K as if it came just now.
  // How somebody moves about, for the ring around what has the focus (site.css).
  useEffect(() => {
    const { dataset } = document.documentElement;
    const pointer = () => void (dataset.pointer = "");
    const keyboard = (e: KeyboardEvent) => !["Shift", "Control", "Alt", "Meta"].includes(e.key) && delete dataset.pointer;
    document.addEventListener("pointerdown", pointer, true);
    document.addEventListener("keydown", keyboard, true);
    return () => {
      document.removeEventListener("pointerdown", pointer, true);
      document.removeEventListener("keydown", keyboard, true);
    };
  }, []);
  useEffect(() => {
    const early = window.__suEarlySearch;
    delete window.__suEarlySearch;
    if (early?.()) document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true, cancelable: true }));
  }, []);

  // The item pages opened last, for the search.
  const slug = pathname.match(/^\/docs\/([^/]+)\/?$/)?.[1];
  const isItem = Boolean(slug && nav && !nav.docs.some((d) => d.href === `/docs/${slug}`) && slug !== "gallery" && slug !== "whats-new");
  useEffect(() => {
    if (isItem && slug) rememberPage(slug);
  }, [isItem, slug]);

  return (
    <Actions.Provider value={actions}>
      <SearchOpener.Provider value={actions.openSearch}>
        <div className={cn("site site-g site-plain flex min-h-dvh flex-col", SITE_FONT)}>
          <a href="#main" className="site-skip">
            Skip to content
          </a>
          <SiteHeader nav={nav} here={here} onSearch={() => setSearch("")} onMenu={() => setMenu({ tree: false })} onPicks={() => setPicks(true)} />
          {children}
          <Toast />
          <SignInReturn openPicks={actions.openPicks} openSearch={actions.openSearch} />
        </div>
        {menu && Menu.View && <Menu.View nav={nav} tree={menu.tree} here={here} onClose={() => setMenu(null)} />}
        {picks && Picks.View && <Picks.View onClose={() => setPicks(false)} />}
        <SiteSearch open={search !== null} onOpenChange={onSearchChange} initialQuery={search ?? ""} />
      </SearchOpener.Provider>
    </Actions.Provider>
  );
}
