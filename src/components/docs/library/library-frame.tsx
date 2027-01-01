"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { createContext, Suspense, useContext, useDeferredValue, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { NextLink } from "@/components/docs/next-link";
import { useSiteTheme } from "@/components/site/client-hooks";
import { Icon } from "@/components/site/icons";
import { explainFailure, retryable, useLazyPart } from "@/components/site/lazy-part";
import { CategoryRow } from "@/components/site/library-menu";
import { usePicks } from "@/components/site/picks";
import { Sheet } from "@/components/site/sheet";
import { useSite } from "@/components/site/site-shell";
import { nameVars } from "@/components/site/thing";
import { toast } from "@/components/site/toast";
import { cn } from "@/lib/utils";
import { LibraryIcon } from "./library-icons";
import { placeAt, results, type Results } from "./library-results";
import { EMPTY, isNarrowed, libraryState, loadLibrary, queryOf, readQuery, setLibrary, setNames, showNames, useLibraryState, useLoaded, useNames, type Loaded, type LibraryState } from "./library-state";
import { HUES, MOVES, type LibraryNav, type Part, type Place } from "./library-types";
import "./library.css";

interface Library extends Loaded {
  nav: LibraryNav;
  place: Place;
  part?: Part;
  /** What is being shown (a moment behind the field while somebody types fast). */
  state: LibraryState;
  /** What the filters find; undefined while nothing narrows the page, or while the data is on its way. */
  found?: Results;
  narrowed: boolean;
  /** It reads as a list of names. */
  names: boolean;
}
const Context = createContext<Library | null>(null);
export const useLibrary = () => useContext(Context)!;

const loadLooks = retryable(() => import("./library-looks").then((m) => m.LooksRow));
const number = (n: number) => n.toLocaleString("en");

/** The address bar's query, handed over on every change: a link with filters, Back, Forward. Its own Suspense boundary keeps the page in the server's HTML. */
function AddressQuery({ onChange }: { onChange: (search: string) => void }) {
  const search = useSearchParams().toString();
  const pathname = usePathname();
  const apply = useEffectEvent(onChange);
  // Before paint: Back to a filtered library must not show the whole one first (and lose its place on the page).
  useLayoutEffect(() => apply(search), [search, pathname]);
  return null;
}

/**
 * Every page of the library, around its wall: the rail of categories, the name of the place with its count, the filters. It
 * stays while you go from one category to the next. What is narrowed is in the address (`q`, `section`, `cat`, `new`,
 * `motion`, `hue`, `saved`, `open`, `look`, `compare`, `view`); wall or names is remembered in the browser too.
 */
export function LibraryFrame({ nav, children }: { nav: LibraryNav; children: ReactNode }) {
  const pathname = usePathname();
  const now = useLibraryState();
  const state = useDeferredValue(now);
  const { data, entries, failed } = useLoaded();
  const names = useNames();
  const picks = usePicks();
  const theme = useSiteTheme();
  const at = placeAt(nav, pathname, state);

  /* Address ⇄ state. */
  const written = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const read = (search: string) => {
    const from = `${window.location.pathname}?${search}`;
    if (written.current === from) return;
    written.current = from;
    setLibrary(readQuery(search, window.location.hash));
    if (new URLSearchParams(search).get("view") === "names") showNames();
    setReady(true);
  };
  useEffect(() => {
    if (!ready) return;
    const at = window.location.pathname;
    let done = false;
    const write = () => {
      if (done || window.location.pathname !== at) return;
      done = true;
      const query = queryOf(now, true, names);
      written.current = `${at}?${query.slice(1)}`;
      if (query !== window.location.search) window.history.replaceState(null, "", at + query);
    };
    // Typing settles before the address follows (browsers throttle frequent history writes). A link pressed meanwhile gets
    // it written first: a write while the next page is on its way would call that page off.
    const t = window.setTimeout(write, 300);
    const onClick = (e: MouseEvent) => e.target instanceof Element && e.target.closest("a[href]") && write();
    document.addEventListener("click", onClick, true);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("click", onClick, true);
    };
  }, [now, names, ready]);
  // The library is left: the next visit reads its address anew.
  useEffect(
    () => () => {
      written.current = null;
      setLibrary(EMPTY);
    },
    [],
  );

  const narrowed = isNarrowed(state);
  const byQuery = Boolean(at && !at.byPath);
  const needed = narrowed || byQuery || state.open.length > 0 || names || Boolean(state.look);
  const words = state.q.trim() !== "";
  useEffect(() => {
    if (needed) loadLibrary(words);
  }, [needed, words]);
  useEffect(() => {
    if (!failed) return;
    const why = explainFailure(failed, "The library", () => {});
    toast(why.text, failed === "updated" ? why : undefined);
  }, [failed]);

  const has = Boolean(data && (!words || entries));
  const found = useMemo(
    () => (at && data && has && (narrowed || byQuery) ? results(data, entries, nav, at.place, at.part, state, picks, theme) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `at` follows the path and the state
    [data, entries, has, narrowed, byQuery, nav, pathname, state, picks, theme],
  );

  // The early script (src/app/layout.tsx) hid the whole page's wall until this address's filters are drawn.
  const settled = ready && (failed || (state === now && (!needed || has)));
  useLayoutEffect(() => {
    if (settled) delete document.documentElement.dataset.filtered;
  }, [settled]);

  const library = useMemo<Library | null>(
    () => (at ? { nav, place: at.place, part: at.part, state, found, narrowed, names, data, entries, failed } : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- as above
    [nav, pathname, state, found, narrowed, names, data, entries, failed],
  );

  // A docs group has no wall: it is a page of its own.
  if (!at || !library) return children;
  const { place, part } = at;
  const everywhere = place.id === "";
  const label = everywhere && narrowed && found ? "Found" : place.label;
  const count = found && narrowed ? found.list.length : place.count;
  const keep = queryOf({ ...now, part: "", cat: "", open: [] });
  return (
    <Context value={library}>
      <Suspense fallback={null}>
        <AddressQuery onChange={read} />
      </Suspense>
      <div className="lib">
        <a href="#things" className="site-skip">
          Skip to the things
        </a>
        <Rail nav={nav} place={place} part={part} counts={narrowed ? found?.counts : undefined} keep={keep} />
        <div className="lib-main">
          <header className="lib-head">
            <div className="site-fit">
              <h1 className="site-name" style={nameVars(everywhere && narrowed && found ? nav.found : place.fit)}>
                {label} <span>{number(count)}</span>
              </h1>
            </div>
            <div className="lib-say">
              <p className="site-lead">
                {everywhere && narrowed && found ? (state.q.trim() ? `What the library has for “${state.q.trim()}”, best first.` : "From every part of the library.") : place.line}
                {part?.id === "templates" && (
                  <>
                    {" "}
                    <NextLink href="/templates" className="lib-inline">
                      See them by kind of site
                    </NextLink>
                  </>
                )}
              </p>
              <Views names={names} look={now.look} />
            </div>
          </header>
          {/* Two or three things need no filters, until you come with one set. */}
          {(place.count > 6 || isNarrowed(now)) && <Bar place={place} state={now} found={found} picks={picks.length} names={names} narrowed={isNarrowed(now)} />}
          {children}
          <p role="status" className="sr-only">
            {narrowed && found ? `${number(count)} of ${number(place.count)} ${everywhere ? "things" : `in ${place.label}`}` : ""}
          </p>
        </div>
      </div>
      <Dock place={place} state={now} found={found} picks={picks.length} names={names} count={count} />
    </Context>
  );
}

/* ── The rail ── */

/** Every category with its count, in a column that keeps its place and scrolls by itself. Under a filter the counts say what it finds there. */
function Rail({ nav, place, part, counts, keep }: { nav: LibraryNav; place: Place; part?: Part; counts?: Map<string, number>; keep: string }) {
  const rail = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const box = rail.current;
    const here = box?.querySelector<HTMLElement>("[aria-current]");
    if (!box || !here) return;
    const top = here.offsetTop - box.scrollTop;
    if (top < 20 || top > box.clientHeight - 80) box.scrollTop = here.offsetTop - box.clientHeight / 2;
  }, [place.id]);
  const row = (p: Place, href = p.href + keep) => (
    <div data-none={counts && !counts.get(p.id) ? "" : undefined}>
      <CategoryRow label={p.label} href={href} here={p.id === place.id ? href : undefined} count={counts ? (counts.get(p.id) ?? 0) : p.count} />
    </div>
  );
  return (
    <nav ref={rail} aria-label="Categories" className="lib-rail">
      <h2>{row(nav.all)}</h2>
      {nav.parts.map((p) => {
        const site = p.id === "templates";
        return (
          <section key={p.id} aria-label={p.label}>
            <h2>{row(p, site && (counts || part?.id === p.id) ? `/docs/gallery?section=templates${keep.replace("?", "&")}` : undefined)}</h2>
            {/* The kinds of site are on /templates; its categories show while you are in one. */}
            {(!site || part?.id === p.id) && (
              <ul>
                {p.categories.map((c) => (
                  <li key={c.id}>{row(c)}</li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </nav>
  );
}

/* ── Wall or names, and a theme for the previews ── */

function Views({ names, look }: { names: boolean; look: string }) {
  const [open, setOpen] = useState(false);
  const shown = !names && (open || look !== "");
  return (
    <>
      <div className="lib-views">
        {/* Names have no previews to paint. First in the row, so that the switch stays under the pointer. */}
        {!names && (
          <button
            type="button"
            className="lib-chip"
            aria-expanded={shown}
            aria-controls="lib-looks"
            onClick={() => {
              setOpen(!shown);
              if (shown) setLibrary({ look: "" });
            }}
            onPointerEnter={() => void loadLooks().catch(() => {})}
          >
            <LibraryIcon name="theme" />
            Try a theme
          </button>
        )}
        <ViewSwitch names={names} />
      </div>
      {shown && <Looks id="lib-looks" look={look} />}
    </>
  );
}

function ViewSwitch({ names }: { names: boolean }) {
  return (
    <div role="group" aria-label="Show as" className="lib-switch">
      <button type="button" aria-pressed={!names} onClick={() => setNames(false)}>
        <LibraryIcon name="wall" />
        Wall
      </button>
      <button type="button" aria-pressed={names} onPointerEnter={() => loadLibrary()} onClick={() => setNames(true)}>
        <LibraryIcon name="names" />
        Names
      </button>
    </div>
  );
}

function Looks({ id, look }: { id?: string; look: string }) {
  const { View, failed, retry } = useLazyPart(loadLooks, true);
  const why = failed && explainFailure(failed, "The themes", retry);
  return (
    <div id={id} className="lib-looks">
      {View ? (
        <View look={look} onChange={(next) => setLibrary({ look: next })} />
      ) : why ? (
        <button type="button" className="lib-chip" onClick={why.act}>
          {failed === "updated" ? "The site was updated. Reload" : "The themes could not load. Try again"}
        </button>
      ) : null}
    </div>
  );
}

/* ── Filters ── */

interface FilterProps {
  place: Place;
  state: LibraryState;
  found?: Results;
  picks: number;
}
/** A filter somebody set starts at the top of what it finds. */
function narrow(patch: Partial<LibraryState>) {
  setLibrary(patch);
  if (window.scrollY > 0) window.scrollTo(0, 0);
}
const clear = () => narrow({ q: "", isNew: false, moves: [], hue: "", saved: false });

function Filters({ place, state, found, picks }: FilterProps) {
  const has = found?.has ?? place.has;
  const theme = useSiteTheme();
  const hues = found ? [...found.hues] : place.hues[theme];
  const chip = (on: boolean, label: string, n: number | undefined, set: () => void) => (
    <button key={label} type="button" className="lib-chip" aria-pressed={on} onClick={set}>
      {label}
      {n !== undefined && <span>{n}</span>}
    </button>
  );
  return (
    <>
      <div role="group" aria-label="Show only" className="lib-chips">
        {(has[0] > 0 || state.isNew) && chip(state.isNew, "New", has[0], () => narrow({ isNew: !state.isNew }))}
        {MOVES.map((m, i) => {
          const on = state.moves.includes(m.id);
          // "Drawn on canvas" says how a thing is made: only an older link still asks for it.
          if (!on && (!has[i + 1] || m.id === "canvas")) return null;
          return chip(on, m.label, has[i + 1], () => narrow({ moves: on ? state.moves.filter((x) => x !== m.id) : [...state.moves, m.id] }));
        })}
        {(picks > 0 || state.saved) && chip(state.saved, "My picks", found?.picked ?? (place.id ? undefined : picks), () => narrow({ saved: !state.saved }))}
      </div>
      <div role="group" aria-label="By colour" className="lib-hues">
        {HUES.map((h) => {
          const on = state.hue === h.id;
          const name = h.id[0].toUpperCase() + h.id.slice(1);
          const none = !on && !hues.includes(h.id);
          return (
            <button
              key={h.id}
              type="button"
              aria-pressed={on}
              aria-label={name}
              title={none ? `${name}: nothing here` : name}
              disabled={none}
              style={{ "--h": h.hue, ...(h.hue < 0 ? { "--c": 0 } : {}) } as React.CSSProperties}
              onClick={() => narrow({ hue: on ? "" : h.id })}
            />
          );
        })}
      </div>
    </>
  );
}

/** From a tablet on: the filters in one row, which stays under the header. */
function Bar({ narrowed, names, ...filters }: FilterProps & { narrowed: boolean; names: boolean }) {
  const { openMenu } = useSite();
  const want = () => loadLibrary();
  return (
    <div className="lib-bar" role="group" aria-label="Filters" onPointerEnter={want} onFocus={want}>
      <button type="button" className="lib-chip lib-tree" aria-haspopup="dialog" onClick={() => openMenu({ tree: true })}>
        <LibraryIcon name="list" />
        Categories
      </button>
      <Filters {...filters} />
      {narrowed && (
        <span className="lib-end">
          <button
            type="button"
            className="lib-chip"
            aria-label="Copy a link to this"
            title="Copy a link to this"
            onClick={() => {
              const url = window.location.origin + window.location.pathname + queryOf(libraryState(), true, names);
              void navigator.clipboard?.writeText(url).then(
                () => toast("Link copied"),
                () => toast("The browser did not let the link be copied. It is in the address bar."),
              );
            }}
          >
            <LibraryIcon name="link" />
          </button>
          <button type="button" className="lib-chip" onClick={clear}>
            <Icon name="close" />
            Clear
          </button>
        </span>
      )}
    </div>
  );
}

/** On a phone: categories and filters at the thumb, over the pictures. */
function Dock({ names, count, ...filters }: FilterProps & { names: boolean; count: number }) {
  const { openMenu } = useSite();
  const [open, setOpen] = useState(false);
  const { state, place } = filters;
  const on = (state.q.trim() ? 1 : 0) + (state.isNew ? 1 : 0) + state.moves.length + (state.hue ? 1 : 0) + (state.saved ? 1 : 0) + (state.look ? 1 : 0);
  return (
    <>
      <div className="site-dock lib-dock site-g site-plain">
        <button type="button" className="site-btn" aria-haspopup="dialog" onClick={() => openMenu({ tree: true })}>
          <LibraryIcon name="list" />
          Categories
        </button>
        <button
          type="button"
          className="site-btn"
          data-fill={on ? "" : undefined}
          aria-haspopup="dialog"
          onClick={() => {
            loadLibrary(true);
            setOpen(true);
          }}
        >
          <LibraryIcon name="filter" />
          Filters{on > 0 && ` ${on}`}
        </button>
      </div>
      {open && (
        <Sheet label="Filters" className="lib-sheet" onClose={() => setOpen(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setOpen(false);
            }}
          >
            <header>
              <h2 className="site-h3">{place.id ? `In ${place.label}` : "In everything"}</h2>
              <button type="button" className="site-ib" aria-label="Close the filters" data-first="" onClick={() => setOpen(false)}>
                <Icon name="close" />
              </button>
            </header>
            <label className="lib-field">
              <Icon name="search" />
              <input type="search" aria-label="Filter by word" placeholder="Name it or say what it does" enterKeyHint="done" autoComplete="off" spellCheck={false} value={state.q} onChange={(e) => narrow({ q: e.target.value })} />
            </label>
            <Filters {...filters} />
            <ViewSwitch names={names} />
            {!names && <Looks look={state.look} />}
            <footer>
              <button type="button" className="site-btn" disabled={!on} onClick={() => narrow({ ...EMPTY, part: state.part, cat: state.cat, open: state.open })}>
                Clear
              </button>
              <button type="submit" className={cn("site-btn flex-1")} data-fill="">
                Show {number(count)}
              </button>
            </footer>
          </form>
        </Sheet>
      )}
    </>
  );
}
