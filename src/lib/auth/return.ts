/**
 * The way back from a sign-in at GitHub or Google: the page forgets where its visitor was and what was open. This notes it
 * in the tab before it leaves and gives it back once. A link from an email opens another tab, which has no note.
 */
export interface Place {
  path: string;
  y: number;
  /** The sheet that was open, and what was typed in the search. */
  sheet?: "picks" | "search";
  query?: string;
  /** Beside a stage: which example, and which tab of the card that takes it. */
  example?: number;
  tab?: string;
  /** Code was asked for (or copying it), not just the account. */
  copy: boolean;
  at: number;
}
const KEY = "su-sign-in-from";
/** A note older than this is from an attempt that was given up, ms. */
const FRESH = 20 * 60_000;

const here = () => window.location.pathname + window.location.search;

export function notePlace(copy: boolean) {
  const search = document.querySelector<HTMLInputElement>("dialog.site-seek[open] input");
  const example = [...document.querySelectorAll('.site-choices[aria-label="Examples"] button')].findIndex((b) => b.getAttribute("aria-pressed") === "true");
  const place: Place = {
    path: here(),
    y: window.scrollY,
    sheet: search ? "search" : document.querySelector("dialog.site-picks[open]") ? "picks" : undefined,
    query: search?.value,
    example: example > 0 ? example : undefined,
    tab: document.querySelector('.site-take [role="tab"][aria-selected="true"]')?.id,
    copy,
    at: Date.now(),
  };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(place));
  } catch {
    /* storage blocked: back at the top of the page, as before */
  }
}

/** The note for this page, once. */
export function takePlace(): Place | undefined {
  try {
    const note = sessionStorage.getItem(KEY);
    if (!note) return undefined;
    sessionStorage.removeItem(KEY);
    const place = JSON.parse(note) as Place;
    return place.path === here() && Date.now() - place.at < FRESH ? place : undefined;
  } catch {
    return undefined;
  }
}
