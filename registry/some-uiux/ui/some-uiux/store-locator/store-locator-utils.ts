/** @registry part-of="store-locator" */
import type { OpeningSchedule } from "../opening-hours/opening-hours-utils";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface StoreLocation extends LatLng, Partial<Pick<OpeningSchedule, "holidays">> {
  id: string;
  name: string;
  /** One line: street, postcode and town. The search looks here too. */
  address: string;
  hours: OpeningSchedule["hours"];
  /** IANA zone of this shop. Default the locator's `timeZone`. */
  timeZone?: string;
  phone?: string;
  /** What this shop offers, matched against the filters. */
  services?: readonly string[];
  /** A line for people who are on their way: the entrance, parking, a lift. */
  note?: string;
}

const EARTH = 6371.0088;
const rad = (d: number) => (d * Math.PI) / 180;
/** Kilometres in a straight line over the globe. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * EARTH * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** "350 m", "2.4 km", "38 km", or "0.2 mi". Rounded the way people say it. */
export function distanceText(km: number, unit: "km" | "mi" = "km", locale = "en-US"): string {
  const number = (n: number, digits: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(n);
  if (unit === "km" && km < 0.975) return `${number(Math.max(50, Math.round((km * 1000) / 50) * 50), 0)} m`;
  const n = unit === "km" ? km : km / 1.609344;
  return `${number(unit === "mi" ? Math.max(0.1, n) : n, n < 9.95 ? 1 : 0)} ${unit}`;
}

/** Lower case, no accents: "Đống Đa" is found by "dong da". */
export const plainText = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .replace(/[øØ]/g, "o")
    .replace(/ß/g, "ss")
    .toLowerCase();

/** Every word of the search has to start a word of the shop's name or address. */
export function matchesQuery(store: Pick<StoreLocation, "name" | "address">, query: string): boolean {
  const words = plainText(`${store.name} ${store.address}`).split(/[^\p{L}\p{N}]+/u);
  return plainText(query)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .every((q) => words.some((w) => w.startsWith(q)));
}
