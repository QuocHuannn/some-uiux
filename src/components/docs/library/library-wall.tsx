"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { NextLink } from "@/components/docs/next-link";
import { useSiteTheme } from "@/components/site/client-hooks";
import { Icon } from "@/components/site/icons";
import { retryable, useLazyPart } from "@/components/site/lazy-part";
import { Tile } from "@/components/site/tile";
import { Wall } from "@/components/site/wall";
import { WallClips } from "@/components/site/wall-clips";
import { START_HREF } from "@/lib/kit-paths";
import { useLibrary } from "./library-frame";
import { tellKeys, walk } from "./library-keys";
import { LibraryNames } from "./library-names";
import { search } from "./library-results";
import { queryOf, setLibrary, type LibraryState } from "./library-state";
import { MOVES, sectionsOf, type LibraryThing, type Section } from "./library-types";

const loadLayer = retryable(() => import("./library-looks").then((m) => m.LookLayer));

/**
 * What hangs in the library: the page's own sections from the server's HTML while nothing is asked for, else what the filters
 * find, or the names. Arrow keys walk over it.
 */
export function LibraryWall({ sections, kits = false }: { sections: Section[]; /** Ends with the way to the style kits. */ kits?: boolean }) {
  const { nav, place, part, state, found, narrowed, names, data, failed } = useLibrary();
  const box = useRef<HTMLDivElement>(null);
  const theme = useSiteTheme();
  const byQuery = place.id !== "" && sections.length !== 1 && !sections.some((s) => s.id === part?.categories[0].id);
  const key = place.id + queryOf(state, false);

  const shown = useMemo<Section[]>(() => {
    if (!data) return sections;
    const of = (id: string) => data.items[id]?.map((i) => data.things[i]) ?? [];
    const opened = state.open.filter((id) => data.items[id]);
    if (part && place.id === part.id && (byQuery || opened.length)) return sectionsOf(part, of, opened);
    if (!place.id && opened.length) {
      const all = nav.parts.flatMap((p) => p.categories).filter((c) => opened.includes(c.id));
      return [...all.map((c) => ({ id: c.id, label: c.label, href: c.href, line: c.line, count: c.count, things: of(c.id) })), ...sections.filter((s) => !opened.includes(s.id))];
    }
    return sections;
  }, [data, sections, state.open, part, place.id, byQuery, nav]);

  const Layer = useLazyPart(loadLayer, state.look !== "").View;
  const list = narrowed || (byQuery && place.id !== part?.id) ? found?.list : undefined;
  // Filters asked for, and the data not here yet: what was there stays, quieter.
  const waiting = !failed && ((narrowed && !found) || (names && !data));

  let what;
  if (names && data) {
    const all = place.id ? (place.id === part?.id ? part.categories.map((c) => c.id) : [place.id]).flatMap((id) => data.items[id]) : data.things.map((_, i) => i);
    const things = narrowed && found ? found.list : [...new Set(all)].map((i) => data.things[i]);
    what = things.length ? <LibraryNames things={things} ranked={state.q.trim() !== ""} /> : <Nothing />;
  } else if (list && !list.length) what = <Nothing />;
  else if (list) {
    what = <Hang key={key} id={key} things={list} clips={!state.look} />;
    // The page of everything has a heading over its first row. What was asked for takes its place, so the row stays put.
    if (!place.id)
      what = (
        <section aria-labelledby="asked" className="lib-stretch">
          <header>
            <h2 id="asked" className="site-h3">
              {askedFor(state)}
            </h2>
          </header>
          {what}
        </section>
      );
  } else if (shown.length === 1 && !shown[0].label) what = <Hang key={place.id} id={place.id} things={shown[0].things} whole clips={!state.look} />;
  else what = shown.map((s) => <Stretch key={s.id} section={s} />);

  const category = part && place.id !== part.id ? part.categories[part.categories.findIndex((c) => c.id === place.id) + 1] : undefined;
  return (
    <>
      <div
        id="things"
        ref={box}
        tabIndex={-1}
        className="lib-hang"
        aria-busy={waiting}
        data-found={narrowed ? "" : undefined}
        data-look={state.look || undefined}
        onKeyDown={walk}
        onFocus={(e) => tellKeys(e.target)}
      >
        {what}
      </div>
      {Layer && state.look && !names && <Layer root={box} look={state.look} theme={theme} data={data} />}
      {list && list.length > 0 && place.id !== "" && state.q.trim() && (found?.counts.get("") ?? 0) > list.length && (
        <p className="lib-next">
          <NextLink href={`/docs/gallery${queryOf(state, false)}`}>
            Show all {found?.counts.get("")} in the whole library
            <Icon name="right" />
          </NextLink>
        </p>
      )}
      {!narrowed && category && (
        <p className="lib-next">
          Next:{" "}
          <NextLink href={category.href}>
            {category.label} <span>{category.count}</span>
            <Icon name="right" />
          </NextLink>
        </p>
      )}
      {!narrowed && !names && !place.id && kits && (
        <p className="lib-next">
          Not sure where to start?{" "}
          <NextLink href={START_HREF}>
            Pick a style kit
            <Icon name="right" />
          </NextLink>
        </p>
      )}
    </>
  );
}

/** The filters in words: "“date”, Animated, Blue". */
function askedFor({ q, isNew, moves, hue, saved }: LibraryState): string {
  const words = [q.trim() && `“${q.trim()}”`, isNew && "New", ...MOVES.filter((m) => moves.includes(m.id)).map((m) => m.label), hue && hue[0].toUpperCase() + hue.slice(1), saved && "Saved"];
  return words.filter(Boolean).join(", ");
}

/** One heading and its first things, in full rows. */
function Stretch({ section: { id, label, href, line, count, things, rows } }: { section: Section }) {
  const { state } = useLibrary();
  return (
    <section aria-labelledby={id} className="lib-stretch">
      <header>
        <h2 id={id} className="site-h3">
          {href ? <NextLink href={href}>{label}</NextLink> : label} <span>{count}</span>
        </h2>
        {line && <p>{line}</p>}
        {href && (
          <NextLink href={href} className="site-link" aria-label={id === "new" ? "All that is new" : `See all ${count} in ${label}`}>
            See all {count}
          </NextLink>
        )}
      </header>
      <Wall things={things} rows={rows} clips={!state.look} />
    </section>
  );
}

/** Things that are hung at once: full rows at one to four columns. */
const PIECE = 24;

/** How many pieces were hung, by place and filters: Back finds the wall as long as it was. */
const hung = new Map<string, number>();

/**
 * A long wall in pieces. `whole`: all of it is in the page (a category, for search engines and without script), and a phone
 * shows the first piece with a button for more; else the next piece is hung when the end comes near, on a phone when asked.
 */
function Hang({ id, things, whole = false, clips }: { id: string; things: LibraryThing[]; whole?: boolean; clips: boolean }) {
  const all = useMemo(() => Array.from({ length: Math.ceil(things.length / PIECE) }, (_, i) => things.slice(i * PIECE, (i + 1) * PIECE)), [things]);
  const box = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(1);
  const end = useRef<HTMLDivElement>(null);
  const from = useRef<number>(undefined);
  // After hydration, before paint.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useLayoutEffect(() => setN(hung.get(id) ?? 1), [id]);
  const more = () => {
    hung.set(id, n + 1);
    setN(n + 1);
  };
  const go = useRef(more);
  useEffect(() => {
    go.current = more;
  });
  useEffect(() => {
    if (whole || !end.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && go.current(), { rootMargin: "1400px 0px" });
    io.observe(end.current);
    return () => io.disconnect();
  }, [whole, n]);
  // The button is gone or has moved down: the focus goes to the first thing it brought.
  useEffect(() => {
    if (from.current === undefined) return;
    box.current?.firstElementChild?.children[from.current]?.querySelector("a")?.focus({ preventScroll: true });
    from.current = undefined;
  }, [n]);
  const left = things.length - n * PIECE;
  const wall = (
    <div ref={box} className="site-wall-box">
      <div className="site-wall">
        {all.slice(0, whole ? undefined : n).map((p, i) => (
          // Not a box of its own: all pieces lie in one grid.
          <div key={i} className={i >= n ? "lib-later" : "contents"}>
            {p.map((t) => (
              <Tile key={t.slug} thing={t} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <>
      {clips ? <WallClips>{wall}</WallClips> : wall}
      {left > 0 && (
        <>
          <div ref={end} className="lib-end-mark" />
          <button
            type="button"
            className="site-btn lib-more"
            onClick={() => {
              from.current = n;
              more();
            }}
          >
            Show {Math.min(left, PIECE)} more of {things.length}
          </button>
        </>
      )}
    </>
  );
}

/** Words that lead somewhere, each offered only when it finds something under the other filters. */
const TRY = ["chat", "table", "chart", "form", "pricing", "login", "upload", "calendar", "map", "button"];

/** Nothing found: what was asked, words that do find something here, and the way out. */
function Nothing() {
  const { place, state, data, entries, nav, found } = useLibrary();
  const q = state.q.trim();
  const inPlace = useMemo(() => {
    if (!data || !entries || !q) return { words: [], everywhere: 0 };
    const by = new Map(data.things.map((t) => [t.slug, t]));
    const ids = place.id ? (nav.parts.find((p) => p.id === place.id)?.categories.map((c) => c.id) ?? [place.id]) : undefined;
    const here = ids && new Set(ids.flatMap((id) => data.items[id].map((i) => data.things[i])));
    return {
      words: TRY.map((w) => ({ w, n: search(w, entries, by).filter((t) => !here || here.has(t)).length })).filter((x) => x.n > 0).slice(0, 5),
      everywhere: here ? search(q, entries, by).length : 0,
    };
  }, [data, entries, q, place.id, nav]);
  // The same filters over everything ("blue" in Forms: none, but 43 elsewhere).
  const elsewhere = place.id ? (found?.counts.get("") ?? 0) : 0;
  const filters = state.isNew || state.moves.length > 0 || state.hue !== "" || state.saved;
  const noFilters = { isNew: false, moves: [], hue: "", saved: false };
  const empty = state.saved && !q && !state.isNew && !state.moves.length && !state.hue;
  return (
    <div className="lib-nothing">
      <h2 className="site-h2">{empty ? "Nothing saved here yet" : q ? `Nothing ${place.id ? `in ${place.label} ` : ""}for “${q}”` : "Nothing here matches"}</h2>
      <p className="site-lead">
        {empty
          ? "Save under a picture keeps a thing in this browser, and your agent gets one prompt for everything you saved."
          : q
            ? elsewhere > 0 || inPlace.everywhere > 0
              ? `${filters ? "Not with these filters. " : ""}The rest of the library has it.`
              : `No name, use or description has it${filters ? " under these filters" : ""}. Try what it does, like “drag” or “compare”.`
            : "No thing fits all of these filters at once. Take one off, or start again."}
      </p>
      {inPlace.words.length > 0 && (
        <ul aria-label="Searches that find something here">
          {inPlace.words.map(({ w, n }) => (
            <li key={w}>
              <button type="button" className="lib-chip" onClick={() => setLibrary({ q: w, ...noFilters })}>
                {w}
                <span>{n}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="flex flex-wrap gap-2">
        {elsewhere > 0 ? (
          <NextLink href={`/docs/gallery${queryOf(state, false)}`} className="site-btn" data-fill="">
            Show {elsewhere} in the whole library
          </NextLink>
        ) : inPlace.everywhere > 0 && (
          <NextLink href={`/docs/gallery?q=${encodeURIComponent(q)}`} className="site-btn" data-fill="">
            Show {inPlace.everywhere} in the whole library
          </NextLink>
        )}
        {q && filters && (
          <button type="button" className="site-btn" onClick={() => setLibrary(noFilters)}>
            Keep the word, drop the filters
          </button>
        )}
        <button type="button" className="site-btn" onClick={() => setLibrary({ q: "", ...noFilters })}>
          {place.id ? `Show all ${place.label}` : "Show everything"}
        </button>
      </p>
    </div>
  );
}
