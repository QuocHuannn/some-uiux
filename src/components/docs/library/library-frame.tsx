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
import { nameVars } from "@/components/site/thing";
import { toast } from "@/components/site/toast";
import { LibraryIcon } from "./library-icons";
import { Menu, Options, Swatch } from "./library-menu";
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

const loadLooks = retryable(() => import("./library-looks").then((m) => m.LookOptions));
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
 * `motion`, `hue`, `saved`, `open`, `look`, `compare`, `view`); grid or list is remembered in the browser too.
 */
export function LibraryFrame({ nav, children }: { nav: LibraryNav; children: ReactNode }) {
  const pathname = usePathname();
  const now = useLibraryState();
  // Typing may wait for the list; what an address asks for may not: Back must find the wall it left before the browser
  // returns to its place on it.
  const late = useDeferredValue(now);
  const [asked, setAsked] = useState<LibraryState>();
  const state = now === asked ? now : late;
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
    setAsked(libraryState());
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
            {/* Beside the rail it is the rail that says where one is. */}
            {!everywhere && (
              <nav aria-label="Where this is" className="lib-crumb">
                <NextLink href="/docs/gallery">Library</NextLink>
                {part && part.id !== place.id && (
                  <>
                    <span aria-hidden="true">/</span>
                    <NextLink href={part.href}>{part.label}</NextLink>
                  </>
                )}
              </nav>
            )}
            <div className="site-fit">
              <h1 className="site-name" style={nameVars(everywhere && narrowed && found ? nav.found : narrowed && found ? place.some : place.fit)}>
                {label} <span>{narrowed && found && !everywhere ? `${number(count)} of ${number(place.count)}` : number(count)}</span>
              </h1>
            </div>
            <p className="site-lead">
              {everywhere && narrowed && found ? (state.q.trim() ? `What the library has for “${state.q.trim()}”, best first.` : "From every part of the library.") : place.line}
              {/* Its room is kept too: a sentence that grows to a second line would push the things down. */}
              <span className="lib-copy" data-on={narrowed && found ? "" : undefined}>
                {" "}
                <CopyLink names={names} />
              </span>
              {part?.id === "templates" && (
                <>
                  {" "}
                  <NextLink href="/templates" className="lib-inline">
                    See them by kind of site
                  </NextLink>
                </>
              )}
            </p>
          </header>
          <Bar nav={nav} keep={keep} place={place} part={part} state={now} found={found} picks={picks.length} names={names} count={count} />
          {children}
          <p role="status" className="sr-only">
            {narrowed && found ? `${number(count)} of ${number(place.count)} ${everywhere ? "things" : `in ${place.label}`}` : ""}
          </p>
        </div>
      </div>
    </Context>
  );
}

/* ── The rail ── */

/** Every category with its count, in a column that keeps its place and scrolls by itself. Under a filter the counts say what it finds there. */
function Rail({ nav, place, part, counts, keep, className = "lib-rail" }: { nav: LibraryNav; place: Place; part?: Part; counts?: Map<string, number>; keep: string; className?: string }) {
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
    <nav ref={rail} aria-label="Categories" className={className}>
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

/* ── The one bar: what to show, and how ── */

/** A filter somebody set starts at the top of what it finds. */
function narrow(patch: Partial<LibraryState>) {
  setLibrary(patch);
  if (window.scrollY > 0) window.scrollTo(0, 0);
}
function clear() {
  const { q, isNew, moves, hue, saved } = libraryState();
  narrow({ q: "", isNew: false, moves: [], hue: "", saved: false });
  toast("Filters cleared", { label: "Undo", act: () => narrow({ q, isNew, moves, hue, saved }) });
}

/** The address of what the filters show. */
const CopyLink = ({ names }: { names: boolean }) => (
  <button
    type="button"
    className="lib-inline"
    onClick={() => {
      const url = window.location.origin + window.location.pathname + queryOf(libraryState(), true, names);
      void navigator.clipboard?.writeText(url).then(
        () => toast("Link copied"),
        () => toast("The browser did not let the link be copied. It is in the address bar."),
      );
    }}
  >
    Copy a link to this
  </button>
);

interface FilterProps {
  place: Place;
  state: LibraryState;
  found?: Results;
  picks: number;
}

/** What to show, each with how many there are under the other filters. */
function Shows({ place, state, found, picks }: FilterProps) {
  const has = found?.has ?? place.has;
  // One that would show nothing stays where it is, pale: nothing moves under the pointer.
  const chip = (on: boolean, label: string, n: number | undefined, most: number, set: () => void, none = n === 0) => (
    <button key={label} type="button" className="lib-chip" aria-pressed={on} disabled={!on && none} onClick={set}>
      {label}
      {/* Room for the largest number it can have, so the next chip stays put. */}
      {n !== undefined && <span style={{ minWidth: `${String(most).length}ch` }}>{n}</span>}
    </button>
  );
  const chips = [
    (place.has[0] > 0 || state.isNew) && chip(state.isNew, "New", has[0], place.has[0], () => narrow({ isNew: !state.isNew })),
    ...MOVES.map((m, i) => {
      const on = state.moves.includes(m.id);
      // "Drawn on canvas" says how a thing is made: only an older link still asks for it.
      if (!on && (!place.has[i + 1] || m.id === "canvas")) return false;
      return chip(on, m.label, has[i + 1], place.has[i + 1], () => narrow({ moves: on ? state.moves.filter((x) => x !== m.id) : [...state.moves, m.id] }));
    }),
    // Always there, so the first thing saved moves nothing.
    chip(state.saved, "Saved", undefined, 0, () => narrow({ saved: !state.saved }), (found?.picked ?? picks) === 0),
  ].filter(Boolean);
  return (
    <div role="group" aria-label="Show only" className="lib-chips">
      {chips}
    </div>
  );
}

const capital = (word: string) => word[0].toUpperCase() + word.slice(1);

function Colours({ place, state, found, className }: FilterProps & { className?: string }) {
  const theme = useSiteTheme();
  const counts = found?.hues ?? place.hues[theme];
  return (
    <Options
      label="Colour"
      className={className}
      value={state.hue}
      onChange={(hue) => narrow({ hue })}
      options={[{ id: "", name: "Any colour" }, ...HUES.map((h, i) => ({ id: h.id, name: capital(h.id), sample: <Swatch hue={h.hue} />, count: counts[i], none: !counts[i] }))]}
    />
  );
}

function ViewSwitch({ names }: { names: boolean }) {
  return (
    <div role="group" aria-label="Show as" className="lib-switch">
      <button type="button" aria-pressed={!names} onClick={() => setNames(false)}>
        <LibraryIcon name="grid" />
        Grid
      </button>
      <button type="button" aria-pressed={names} onPointerEnter={() => loadLibrary()} onClick={() => { setNames(true); toast("Shown as a list, on your next visit too"); }}>
        <LibraryIcon name="list" />
        List
      </button>
    </div>
  );
}

function Looks({ look, className }: { look: string; className?: string }) {
  const { View, failed, retry } = useLazyPart(loadLooks, true);
  const why = failed && explainFailure(failed, "The themes", retry);
  if (View) return <View look={look} className={className} onChange={(next) => setLibrary({ look: next })} />;
  return why ? (
    <button type="button" className="lib-chip" onClick={why.act}>
      {failed === "updated" ? "The site was updated. Reload" : "The themes could not load. Try again"}
    </button>
  ) : null;
}

/**
 * The filters and the way to look at the things, in one bar under the header. Beside the rail everything is in it; narrower
 * it has the categories, and on a phone the filters open in a sheet.
 */
function Bar({ nav, keep, part, names, count, ...filters }: FilterProps & { nav: LibraryNav; keep: string; part?: Part; names: boolean; count: number }) {
  const [sheet, setSheet] = useState(false);
  const [tree, setTree] = useState(false);
  const { state, place } = filters;
  const want = () => loadLibrary();
  const narrowed = isNarrowed(state);
  const hue = HUES.find((h) => h.id === state.hue);
  const on = (state.q.trim() ? 1 : 0) + (state.isNew ? 1 : 0) + state.moves.length + (state.hue ? 1 : 0) + (state.saved ? 1 : 0) + (state.look ? 1 : 0);
  // Two or three things need no filters, until somebody comes with one set.
  const few = place.count <= 6 && !narrowed;
  return (
    <div className="lib-bar" role="group" aria-label="Filters and view" onPointerEnter={want} onFocus={want}>
      <button type="button" className="lib-chip lib-tree" aria-haspopup="dialog" onClick={() => setTree(true)}>
        <LibraryIcon name="tree" />
        Categories
      </button>
      <button
        type="button"
        className="lib-chip lib-more-filters"
        data-on={on ? "" : undefined}
        aria-haspopup="dialog"
        onClick={() => {
          loadLibrary(true);
          setSheet(true);
        }}
      >
        <LibraryIcon name="filter" />
        Filters{on > 0 && <b>{on}</b>}
      </button>
      {!few && (
        <div className="lib-wide">
          <Shows {...filters} />
          <Menu label="Colour" chosen={hue && capital(hue.id)} sample={hue && <Swatch hue={hue.hue} />}>
            <Colours {...filters} />
          </Menu>
        </div>
      )}
      {!few && (
        // Its room is kept: setting a filter moves nothing.
        <button type="button" className="lib-chip lib-clear" style={narrowed ? undefined : { visibility: "hidden" }} onClick={clear}>
          <Icon name="close" />
          Clear
        </button>
      )}
      <div className="lib-view">
        {/* A list has no previews to paint. */}
        {names ? (
          <button type="button" className="lib-chip" disabled>
            Theme
            <Icon name="down" />
          </button>
        ) : (
          <Menu label="Theme" chosen={state.look ? (state.look === "compare" ? "Light and dark" : capital(state.look.replace(/-/g, " "))) : undefined} onOpen={() => void loadLooks().catch(() => {})}>
            <Looks look={state.look} />
          </Menu>
        )}
        <ViewSwitch names={names} />
      </div>
      {tree && (
        <Sheet label="Categories" className="lib-sheet" onClose={() => setTree(false)}>
          <header>
            <h2 className="site-h3">Categories</h2>
            <button type="button" className="site-ib" aria-label="Close the categories" data-first="" onClick={() => setTree(false)}>
              <Icon name="close" />
            </button>
          </header>
          <Rail nav={nav} place={place} part={part} keep={keep} className="lib-branches" />
        </Sheet>
      )}
      {sheet && (
        <Sheet label="Filters" className="lib-sheet" onClose={() => setSheet(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSheet(false);
            }}
          >
            <header>
              <h2 className="site-h3">{place.id ? `Filter ${place.label}` : "Filter everything"}</h2>
              <button type="button" className="site-ib" aria-label="Close the filters" data-first="" onClick={() => setSheet(false)}>
                <Icon name="close" />
              </button>
            </header>
            <label className="lib-field">
              <Icon name="search" />
              <input type="search" aria-label="Filter by word" placeholder="Name it or say what it does" enterKeyHint="done" autoComplete="off" spellCheck={false} value={state.q} onChange={(e) => narrow({ q: e.target.value })} />
            </label>
            <Shows {...filters} />
            <h3>Colour</h3>
            <Colours {...filters} className="lib-picks" />
            {!names && (
              <>
                <h3>Theme of the previews</h3>
                <Looks look={state.look} className="lib-picks" />
              </>
            )}
            <footer>
              <button type="button" className="site-btn" disabled={!on} onClick={() => narrow({ ...EMPTY, part: state.part, cat: state.cat, open: state.open })}>
                Clear
              </button>
              <button type="submit" className="site-btn flex-1" data-fill="">
                Show {number(count)}
              </button>
            </footer>
          </form>
        </Sheet>
      )}
    </div>
  );
}
