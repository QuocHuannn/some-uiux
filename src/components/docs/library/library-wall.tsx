"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { NextLink } from "@/components/docs/next-link";
import { useSiteTheme } from "@/components/site/client-hooks";
import { Icon } from "@/components/site/icons";
import { retryable, useLazyPart } from "@/components/site/lazy-part";
import { Tile } from "@/components/site/tile";
import { Wall } from "@/components/site/wall";
import { START_HREF } from "@/lib/kit-paths";
import { useLibrary } from "./library-frame";
import { tellKeys, walk } from "./library-keys";
import { LibraryNames } from "./library-names";
import { search } from "./library-results";
import { queryOf, setLibrary } from "./library-state";
import { sectionsOf, type LibraryThing, type Section } from "./library-types";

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
      return [...all.map((c) => ({ id: c.id, label: c.label, href: c.href, line: c.line, count: c.count, things: of(c.id) })), ...sections];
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
  } else if (list) what = list.length ? <Hang key={key} id={key} things={list} ranked={state.q.trim() !== ""} /> : <Nothing />;
  else if (shown.length === 1 && !shown[0].label) what = <Hang key={place.id} id={place.id} things={shown[0].things} whole />;
  else what = shown.map((s) => <Stretch key={s.id} section={s} few={place.id !== ""} />);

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

/** One heading and its first things. On a phone a category of many shows two pictures, so the page stays short. */
function Stretch({ section: { id, label, href, line, count, things }, few }: { section: Section; few: boolean }) {
  const [first, more] = few || things.length < 12 ? [things, []] : [things.slice(0, 9), things.slice(9)];
  return (
    <section aria-labelledby={id} className="lib-stretch" data-few={few && things.length < count ? "" : undefined}>
      <header>
        <h2 id={id} className="site-h3">
          {href ? <NextLink href={href}>{label}</NextLink> : label} <span>{count}</span>
        </h2>
        {line && <p>{line}</p>}
        {href && count > things.length && (
          <NextLink href={href} className="site-link" aria-label={`All ${count} in ${label}`}>
            All {count}
          </NextLink>
        )}
      </header>
      <Pictures things={first} />
      {more.length > 0 && (
        <div className="lib-later">
          <Pictures things={more} />
        </div>
      )}
    </section>
  );
}

/** A wall, or, for the few things of a small category, large tiles side by side. `alone`: they are all there is on the page. */
function Pictures({ things, ranked = false, alone = false }: { things: LibraryThing[]; ranked?: boolean; alone?: boolean }) {
  const { state } = useLibrary();
  if (things.length > (alone ? 4 : 3)) return <Wall things={things} wide={5} ranked={ranked} clips={!state.look} />;
  return (
    <div className="lib-small" data-n={things.length} style={{ "--n": things.length } as CSSProperties}>
      {things.map((t) => (
        <Tile key={t.slug} thing={t} big="2 4 w" style={{ gridArea: "auto" }} />
      ))}
    </div>
  );
}

/** Things on one piece of wall: every piece ends in a full row, so the seams do not show. */
const PIECE = 30;
function pieces(things: LibraryThing[]): LibraryThing[][] {
  const out: LibraryThing[][] = [];
  for (let i = 0; i < things.length; i += PIECE) {
    if (things.length - i < 9 && out.length) out[out.length - 1].push(...things.slice(i));
    else out.push(things.slice(i, i + PIECE));
  }
  return out;
}

/** How many pieces were hung, by place and filters: Back finds the wall as long as it was. */
const hung = new Map<string, number>();

/**
 * A long wall in pieces. `whole`: all of it is in the page (a category, for search engines and without script), and a phone
 * shows the first piece with a button for more; else the next piece is hung when the end comes near, on a phone when asked.
 */
function Hang({ id, things, whole = false, ranked = false }: { id: string; things: LibraryThing[]; whole?: boolean; ranked?: boolean }) {
  const all = useMemo(() => pieces(things), [things]);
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
    end.current?.parentElement?.children[from.current]?.querySelector("a")?.focus({ preventScroll: true });
    from.current = undefined;
  }, [n]);
  const left = all.slice(n).reduce((sum, p) => sum + p.length, 0);
  return (
    <>
      {all.slice(0, whole ? undefined : n).map((p, i) => (
        <div key={i} className={i >= n ? "lib-later" : undefined}>
          <Pictures things={p} ranked={ranked && i === 0} alone={all.length === 1} />
        </div>
      ))}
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
            Show {Math.min(left, all[n].length)} more of {things.length}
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
      <h2 className="site-h2">{empty ? "No picks here yet" : "Nothing here matches"}</h2>
      <p className="site-lead">
        {empty
          ? "The plus on a tile adds it to your picks. They stay in this browser, and your agent gets one prompt for all of them."
          : q
            ? `No name, use or description ${place.id ? `in ${place.label}` : "in the library"} has “${q}”${filters ? " under these filters" : ""}. Try what it does, like “drag” or “compare”.`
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
            {elsewhere} in the whole library
          </NextLink>
        ) : inPlace.everywhere > 0 && (
          <NextLink href={`/docs/gallery?q=${encodeURIComponent(q)}`} className="site-btn" data-fill="">
            {inPlace.everywhere} in the whole library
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
