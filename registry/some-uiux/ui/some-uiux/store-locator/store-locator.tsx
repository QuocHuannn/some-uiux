"use client";
/** @registry name="store-locator" type="block" title="Store Locator" description="Find the nearest shop: search by name, street or town, or press Near me, and the list sorts by distance next to a map with the same numbers. Each shop says whether it is open on its own clock, with its week, phone and directions. Handles location turned off, a place that is not found, nothing open and no match, and turns into list or map on a phone." */

/**
 * StoreLocator: a list and a MapView that share one selection. The numbers on the pins are the numbers in the list.
 * Location is asked for only when Near me is pressed, stays in the page, and is never part of a link. When it is
 * refused the search field takes over. `geocode` lets the search field take towns and postcodes; without it, it looks
 * through the shops only.
 *
 * The map frames what the list holds: every match while somebody types or filters, and the starting point with the nearest
 * shop once there is one.
 *
 * On a narrow container the two halves take turns. The map is not loaded until somebody opens it there.
 */

import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button, buttonClass } from "../button";
import { ChipGroup } from "../chip-group/chip-group";
import { Empty } from "../empty";
import { Input } from "../input";
import { MapView, type MapPoint, type MapViewProps } from "../map-view/map-view";
import { OpenStatus, OpeningHours, useMinute } from "../opening-hours/opening-hours";
import { openingStatus, statusText, type OpeningStatus } from "../opening-hours/opening-hours-utils";
import { SegmentedControl } from "../segmented-control";
import { distanceKm, distanceText, matchesQuery, type LatLng, type StoreLocation } from "./store-locator-utils";

export * from "./store-locator-utils";

/** Every visible and spoken string. `{n}`, `{place}`, `{query}`, `{name}` are filled in. */
export const STORE_LOCATOR_MESSAGES = {
  search: "Town, street or name",
  searchShops: "Street or name",
  near: "Near me",
  filters: "Filter shops",
  openNow: "Open now",
  list: "List",
  map: "Map",
  view: "View",
  one: "1 shop",
  many: "{n} shops",
  nearYou: "nearest to you first",
  nearPlace: "nearest to {place} first",
  clear: "Clear",
  you: "You are here",
  directions: "Directions",
  onMap: "Show on map",
  hours: "Opening hours",
  denied: "Location is turned off for this site. Type a town or a street instead.",
  unavailable: "Your location didn’t come through. Try again, or type a town or a street.",
  notFound: "No place called “{query}” turned up. Check the spelling, or try a postcode.",
  searchFailed: "The search isn’t answering. Try again in a moment.",
  noMatch: "No shop matches “{query}”",
  noMatchHint: "Shops are found by name, street and town.",
  lookFor: "Shops near “{query}”",
  noneOpen: "None of these are open now",
  showClosed: "Show closed shops too",
  noFilter: "No shop offers all of that",
  clearFilters: "Clear filters",
  clearSearch: "Clear search",
  pickPin: "Press a number to see the shop.",
};
export type StoreLocatorMessages = typeof STORE_LOCATOR_MESSAGES;

export interface StoreLocatorProps {
  stores: readonly StoreLocation[];
  /** IANA zone of the shops that do not name their own. */
  timeZone: string;
  /** Names the locator for screen readers. */
  label: string;
  /** Services offered as filters, in order. Default every service the shops name. */
  services?: readonly string[];
  /** Turns a town or postcode into a point. Null when there is no such place; a rejection reads as an outage. */
  geocode?: (query: string) => Promise<(LatLng & { label?: string }) | null>;
  /** Replaces the browser's geolocation. Reject with `{ code: 1 }` when the person said no. */
  locate?: () => Promise<LatLng>;
  /** Default an OpenStreetMap route to the shop. */
  directions?: (store: StoreLocation) => string;
  onSelect?: (store: StoreLocation | null) => void;
  /** Extra lines or buttons in an open shop. */
  renderExtra?: (store: StoreLocation) => ReactNode;
  unit?: "km" | "mi";
  locale?: string;
  hourCycle?: 12 | 24;
  /** Passed to MapView: your own tiles, worker and zoom. */
  mapStyle?: MapViewProps["mapStyle"];
  workerUrl?: string;
  selectZoom?: number;
  /** A fixed moment instead of the clock, for a preview. */
  now?: Date;
  messages?: Partial<StoreLocatorMessages>;
  className?: string;
}

const OPEN_NOW = "su:open-now";
const YOU = "su:you";
const COLORS = { open: "oklch(0.6 0.15 155)", "closing-soon": "oklch(0.7 0.16 70)", "opening-soon": "oklch(0.7 0.16 70)", closed: "oklch(0.6 0.01 260)", you: "oklch(0.58 0.2 258)" };
const CONTROLS = { zoom: true, compass: false, locate: false };
/** Room for a pin at the edge of the frame, clear of the attribution line. */
const PADDING = { top: 48, right: 56, bottom: 48, left: 48 };
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m));

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

const browserLocation = () =>
  new Promise<LatLng>((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("no geolocation"));
    // A shop is found just as well from a rough position, which comes faster and costs no battery.
    navigator.geolocation.getCurrentPosition((p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }), reject, { timeout: 10000, maximumAge: 300000 });
  });

interface Row {
  store: StoreLocation;
  n: number;
  km: number | null;
  status: OpeningStatus | null;
}

export function StoreLocator({ stores, timeZone, label, services: servicesProp, geocode, locate = browserLocation, directions = (s) => `https://www.openstreetmap.org/directions?to=${s.lat}%2C${s.lng}`, onSelect, renderExtra, unit = "km", locale = "en-US", hourCycle = 24, mapStyle, workerUrl, selectZoom = 13, now: fixed, messages, className }: StoreLocatorProps) {
  const t = { ...STORE_LOCATOR_MESSAGES, ...messages };
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<string[]>([]);
  const [origin, setOrigin] = useState<(LatLng & { label?: string; query?: string }) | null>(null);
  const [busy, setBusy] = useState<"locate" | "geocode" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [view, setView] = useState("list");
  const clock = useMinute();
  const now = fixed ?? clock;
  const at = now?.getTime();
  const id = useId();
  const listRef = useRef<HTMLOListElement>(null);
  const root = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // The last search or location asked for: an answer that comes after a newer one is dropped.
  const asked = useRef(0);

  const services = useMemo(() => servicesProp ?? [...new Set(stores.flatMap((s) => s.services ?? []))], [servicesProp, stores]);
  const text = query.trim();
  // Text that was looked up as a place says where to start, not what the shop is called.
  const isPlace = !!origin?.query && origin.query === text;

  // Somebody pasted a paragraph: the messages quote the start of it.
  const quoted = text.length > 28 ? `${text.slice(0, 27).trimEnd()}…` : text;

  const { rows, matched, fit } = useMemo(() => {
    const matched = stores.filter((s) => !text || isPlace || matchesQuery(s, text));
    const fit = matched.filter((s) => filters.every((f) => f === OPEN_NOW || s.services?.includes(f)));
    const all = fit
      .map((store) => ({ store, km: origin ? distanceKm(origin, store) : null, status: at === undefined ? null : openingStatus(new Date(at), { hours: store.hours, holidays: store.holidays, timeZone: store.timeZone ?? timeZone }) }))
      .filter((r) => !filters.includes(OPEN_NOW) || !r.status || r.status.isOpen);
    if (origin) all.sort((a, b) => (a.km ?? 0) - (b.km ?? 0));
    return { rows: all.map((r, i): Row => ({ ...r, n: i + 1 })), matched, fit };
  }, [stores, text, isPlace, filters, origin, at, timeZone]);

  const selected = rows.find((r) => r.store.id === picked) ?? null;
  const select = (next: string | null) => {
    setPicked(next);
    onSelect?.(stores.find((s) => s.id === next) ?? null);
  };

  const points = useMemo(() => {
    const list: MapPoint[] = rows.map(({ store, n, km, status }) => {
      const line = status && at !== undefined ? statusText(status, new Date(at), { timeZone: store.timeZone ?? timeZone, locale, hourCycle }) : null;
      return { id: store.id, lat: store.lat, lng: store.lng, label: `${n}. ${store.name}`, description: [line && [line.label, line.detail].filter(Boolean).join(", "), km !== null && distanceText(km, unit, locale)].filter(Boolean).join(", "), status: status?.state ?? "closed", pill: n };
    });
    if (origin) list.push({ id: YOU, lat: origin.lat, lng: origin.lng, label: origin.label ?? t.you, status: "you" });
    return list;
  }, [rows, origin, at, timeZone, locale, hourCycle, unit, t.you]);

  const firstId = rows[0]?.store.id;
  const frame = origin ? [YOU, ...(firstId ? [firstId] : [])] : rows.map((r) => r.store.id);

  // The button that brought the shops back went away with the empty list: its focus goes to the first shop, or to the
  // switch where the map is up instead of the list.
  const landing = useRef(false);
  useEffect(() => {
    if (!landing.current || !rows.length) return;
    landing.current = false;
    const at = [...(root.current?.querySelectorAll<HTMLElement>('[data-store] > button, [role="radio"][data-value="map"]') ?? [])].filter((e) => e.offsetParent);
    (at.find((e) => e.hasAttribute("aria-expanded")) ?? at[0])?.focus();
  }, [rows]);

  // Keep the picked shop in sight in the list's own scroller, also when the list is sorted anew; the page itself stays
  // where it is.
  const shown = selected?.store.id;
  const place = selected?.n;
  useEffect(() => {
    const list = listRef.current;
    const row = shown ? list?.querySelector<HTMLElement>(`[data-store="${CSS.escape(shown)}"]`) : null;
    if (!list || !row || list.scrollHeight <= list.clientHeight) return;
    const l = list.getBoundingClientRect();
    const r = row.getBoundingClientRect();
    const by = r.top < l.top || r.height > l.height ? r.top - l.top : r.bottom > l.bottom ? r.bottom - l.bottom : 0;
    if (by) list.scrollBy({ top: by, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [shown, place]);

  // Nobody is there to pick a shop for once the finder is gone.
  useEffect(
    () => () => {
      asked.current++;
    },
    [],
  );

  /** Sorts from a point and opens the shop closest to it. */
  const startFrom = (point: LatLng & { label?: string; query?: string }) => {
    setOrigin(point);
    setProblem(null);
    const pool = stores.filter((s) => filters.every((f) => (f === OPEN_NOW ? at === undefined || openingStatus(new Date(at), { hours: s.hours, holidays: s.holidays, timeZone: s.timeZone ?? timeZone }).isOpen : s.services?.includes(f))));
    const near = [...pool].sort((a, b) => distanceKm(point, a) - distanceKm(point, b))[0];
    select(near?.id ?? null);
  };

  const nearMe = async () => {
    const turn = ++asked.current;
    setBusy("locate");
    setProblem(null);
    try {
      const { lat, lng } = await locate();
      if (turn !== asked.current) return;
      setQuery("");
      startFrom({ lat, lng });
    } catch (error) {
      if (turn !== asked.current) return;
      const denied = (error as { code?: number } | null)?.code === 1;
      setProblem(denied ? t.denied : t.unavailable);
      if (denied) inputRef.current?.focus();
    } finally {
      if (turn === asked.current) setBusy(null);
    }
  };

  /** `pressed`: from a button that goes away when there is an answer. */
  const lookUp = async (pressed = false) => {
    if (!geocode || !text) return;
    const turn = ++asked.current;
    setBusy("geocode");
    setProblem(null);
    try {
      const place = await geocode(text);
      if (turn !== asked.current) return;
      if (place) {
        landing.current = pressed;
        startFrom({ lat: place.lat, lng: place.lng, label: place.label ?? text, query: text });
      } else setProblem(fill(t.notFound, { query: quoted }));
    } catch {
      if (turn === asked.current) setProblem(t.searchFailed);
    } finally {
      if (turn === asked.current) setBusy(null);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!matched.length) void lookUp();
    else if (firstId) select(firstId);
  };
  const onType = (value: string) => {
    // Typing overtakes a search that is still out.
    asked.current++;
    setBusy(null);
    setProblem(null);
    setQuery(value);
    if (origin?.query) setOrigin(null);
  };
  const clear = () => {
    onType("");
    setOrigin(null);
    inputRef.current?.focus();
  };

  const refilter = (next: (filters: string[]) => string[]) => {
    landing.current = true;
    setFilters(next);
  };

  /** From an open row to the map: the row goes away, so the focus moves up to the switch and brings the map into view. */
  const showMap = () => {
    setView("map");
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('[role="radio"][data-value="map"]')?.focus());
  };

  const count = rows.length === 1 ? t.one : fill(t.many, { n: rows.length });
  const order = origin ? (origin.label ? fill(t.nearPlace, { place: origin.label }) : t.nearYou) : null;

  const details = ({ store }: Row, where: "list" | "map") => {
    const zone = store.timeZone ?? timeZone;
    return (
      <div className="grid gap-3.5">
        {store.note && <p className="text-[13px] leading-relaxed text-muted-foreground">{store.note}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <a href={directions(store)} target="_blank" rel="noopener noreferrer" aria-label={`${t.directions}: ${store.name}`} className={buttonClass("secondary", "sm")}>
            <svg {...S}>
              <path d="M13.5 2.5 9.25 13.5 7.4 8.6 2.5 6.75z" />
            </svg>
            {t.directions}
          </a>
          {store.phone && (
            <a href={`tel:${store.phone.replace(/[^\d+]/g, "")}`} className={buttonClass("secondary", "sm")}>
              <svg {...S}>
                <path d="M5.6 2.75 6.9 5.6 5.5 7a8.5 8.5 0 0 0 3.5 3.5l1.4-1.4 2.85 1.3v2.1a1 1 0 0 1-1.1 1A10 10 0 0 1 2.5 3.85a1 1 0 0 1 1-1.1z" />
              </svg>
              {store.phone}
            </a>
          )}
          {where === "list" && (
            <Button variant="secondary" size="sm" className="@3xl:hidden" onClick={showMap}>
              {t.onMap}
            </Button>
          )}
        </div>
        <OpeningHours hours={store.hours} holidays={store.holidays} timeZone={zone} now={fixed} locale={locale} hourCycle={hourCycle} showStatus={false} collapsible messages={{ show: t.hours }} />
        {!!store.services?.length && <p className="text-[12.5px] leading-relaxed text-muted-foreground">{store.services.join(" · ")}</p>}
        {renderExtra?.(store)}
      </div>
    );
  };

  const heading = ({ store, n, km }: Row) => (
    <>
      <span aria-hidden="true" className={cn("mt-px grid h-6 min-w-6 flex-none place-items-center rounded-full border px-1 text-[12px] font-semibold tabular-nums transition-colors", selected?.store.id === store.id ? "border-foreground bg-foreground text-background" : "border-border bg-background")}>
        {n}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 text-[14px] font-medium">{store.name}</span>
          {km !== null && <span className="flex-none text-[13px] text-muted-foreground tabular-nums">{distanceText(km, unit, locale)}</span>}
        </span>
        <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{store.address}</span>
        <OpenStatus hours={store.hours} holidays={store.holidays} timeZone={store.timeZone ?? timeZone} now={fixed} locale={locale} hourCycle={hourCycle} className="mt-1 text-[13px]" />
      </span>
    </>
  );

  const empty = () => {
    // What to undo first: the filter that emptied the list, or the search.
    if (fit.length && filters.includes(OPEN_NOW))
      return (
        <Empty
          size="sm"
          title={t.noneOpen}
          actions={
            <Button variant="secondary" size="sm" onClick={() => refilter((f) => f.filter((x) => x !== OPEN_NOW))}>
              {t.showClosed}
            </Button>
          }
        />
      );
    if (matched.length)
      return (
        <Empty
          size="sm"
          title={t.noFilter}
          actions={
            <Button variant="secondary" size="sm" onClick={() => refilter(() => [])}>
              {t.clearFilters}
            </Button>
          }
        />
      );
    return (
      <Empty
        size="sm"
        title={fill(t.noMatch, { query: quoted })}
        description={geocode ? undefined : t.noMatchHint}
        actions={
          <>
            {geocode && (
              <Button size="sm" loading={busy === "geocode"} onClick={() => void lookUp(true)}>
                {fill(t.lookFor, { query: quoted })}
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={clear}>
              {t.clearSearch}
            </Button>
          </>
        }
      />
    );
  };

  return (
    <section ref={root} aria-label={label} data-slot="store-locator" className={cn("@container w-full min-w-0", className)}>
      <div className="grid overflow-hidden rounded-xl border border-border bg-card shadow-xs @3xl:h-[640px] @3xl:grid-cols-[minmax(320px,380px)_minmax(0,1fr)]">
        <div className="flex min-h-0 min-w-0 flex-col @3xl:border-e @3xl:border-border">
          <div className="grid gap-3 border-b border-border p-4">
            <form role="search" onSubmit={onSubmit} className="flex gap-2">
              <Input
                ref={inputRef}
                size="lg"
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                className="min-w-0 flex-1 [&_input::-webkit-search-cancel-button]:hidden"
                icon={
                  <svg {...S}>
                    <path d="M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10ZM14 14l-3.5-3.5" />
                  </svg>
                }
                placeholder={geocode ? t.search : t.searchShops}
                aria-label={geocode ? t.search : t.searchShops}
                aria-describedby={problem ? `${id}-problem` : undefined}
                value={query}
                onChange={(e) => onType(e.target.value)}
              />
              <Button
                variant="secondary"
                size="lg"
                loading={busy === "locate"}
                onClick={() => void nearMe()}
                icon={
                  <svg {...S}>
                    <path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M8 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" />
                  </svg>
                }
              >
                {t.near}
              </Button>
            </form>
            {problem && (
              <p id={`${id}-problem`} role="alert" className="text-[13px] leading-snug text-red-700 dark:text-red-300">
                {problem}
              </p>
            )}
            <ChipGroup size="sm" label={t.filters} value={filters} onValueChange={setFilters} options={[{ value: OPEN_NOW, label: t.openNow }, ...services.map((s) => ({ value: s, label: s }))]} />
            <div className="flex min-h-7 items-center justify-between gap-3">
              <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <p role="status" className="min-w-0 text-[13px] text-muted-foreground">
                  {count}
                  {order && rows.length > 0 && `, ${order}`}
                </p>
                {(origin || text) && (
                  <Button variant="quiet" size="sm" className="underline decoration-border underline-offset-4" onClick={clear}>
                    {t.clear}
                  </Button>
                )}
              </div>
              <SegmentedControl
                size="sm"
                aria-label={t.view}
                className="flex-none @3xl:hidden"
                value={view}
                onValueChange={setView}
                options={[
                  { value: "list", label: t.list },
                  { value: "map", label: t.map },
                ]}
              />
            </div>
          </div>
          {rows.length ? (
            <ol ref={listRef} aria-label={label} className={cn("su-scroll relative min-h-0 flex-1 divide-y divide-border overflow-y-auto", view === "map" && "@max-3xl:hidden")}>
              {rows.map((row) => {
                const on = selected?.store.id === row.store.id;
                return (
                  <li key={row.store.id} data-store={row.store.id}>
                    <button
                      type="button"
                      aria-expanded={on}
                      aria-controls={`${id}-${row.store.id}`}
                      onClick={() => select(on ? null : row.store.id)}
                      className={cn("flex w-full cursor-pointer items-start gap-3 px-4 py-3.5 text-start", !on && "hover:bg-[color-mix(in_srgb,var(--muted)_45%,transparent)]", focusRing, "focus-visible:-outline-offset-2")}
                    >
                      {heading(row)}
                    </button>
                    <div id={`${id}-${row.store.id}`} hidden={!on} className="ps-13 pe-4 pb-4">
                      {on && details(row, "list")}
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : null}
          {/* The text found shops by name or street, and it may still be the town somebody meant. */}
          {rows.length > 0 && geocode && text && !isPlace && (
            <div className={cn("border-t border-border p-2", view === "map" && "@max-3xl:hidden")}>
              <Button variant="ghost" size="sm" className="w-full" loading={busy === "geocode"} onClick={() => void lookUp(true)}>
                {fill(t.lookFor, { query: quoted })}
              </Button>
            </div>
          )}
          {!rows.length && (
            <div className="grid flex-1 place-items-center px-4 py-10">{empty()}</div>
          )}
        </div>
        <div className={cn("relative min-w-0", view === "list" && "@max-3xl:hidden")}>
          <MapView
            aria-label={`${label}: ${t.map}`}
            className="h-[400px] rounded-none border-0 sm:h-[400px] @3xl:absolute @3xl:inset-0 @3xl:h-auto!"
            points={points}
            selected={selected?.store.id ?? null}
            onSelect={(next) => next !== YOU && select(next)}
            fit={frame}
            padding={PADDING}
            selectZoom={selectZoom}
            controls={CONTROLS}
            statusColors={COLORS}
            mapStyle={mapStyle}
            workerUrl={workerUrl}
          />
          {/* Beside the list the open row says it all. On its own the map needs the shop under it. */}
          <div className="border-t border-border p-4 @3xl:hidden">
            {selected ? (
              <div className="grid gap-3.5">
                <div className="flex items-start gap-3">{heading(selected)}</div>
                {details(selected, "map")}
              </div>
            ) : (
              <p className="text-[13px] text-muted-foreground">{t.pickPin}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default StoreLocator;
