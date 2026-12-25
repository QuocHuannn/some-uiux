/** @registry part-of="daylight-range" */
/*
 * Where the sun is, from the date, the place and nothing else. Low-precision solar position (Astronomical Almanac / Meeus,
 * ch. 25): the altitude is good to about 0.01 degrees, so a sunrise is good to under a minute at ordinary latitudes.
 * Everything takes instants, so days without a sunrise and days of 23 or 25 hours need no special case.
 */

export interface SunPlace {
  /** Degrees north; south is negative. */
  lat: number;
  /** Degrees east; west is negative. */
  lon: number;
}

export interface SunEvent {
  kind: "rise" | "set";
  at: Date;
}

const RAD = Math.PI / 180;
/** The sun counts as up when its upper edge shows, lifted by the bending of light in the air. */
export const SUN_EDGE = -0.833;

/** Degrees of the sun's centre above the horizon, without the bending of light. */
export function sunAltitude(at: Date | number, { lat, lon }: SunPlace): number {
  const days = Number(at) / 86400000 + 2440587.5 - 2451545;
  const mean = 280.46 + 0.9856474 * days;
  const g = (357.528 + 0.9856003 * days) * RAD;
  const along = (mean + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = (23.439 - 0.0000004 * days) * RAD;
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(along), Math.cos(along));
  const declination = Math.asin(Math.sin(tilt) * Math.sin(along));
  const turn = (280.46061837 + 360.98564736629 * days + lon) * RAD - ascension;
  return Math.asin(Math.sin(lat * RAD) * Math.sin(declination) + Math.cos(lat * RAD) * Math.cos(declination) * Math.cos(turn)) / RAD;
}

export const isSunUp = (at: Date | number, place: SunPlace) => sunAltitude(at, place) >= SUN_EDGE;

/** Every sunrise and sunset between two instants, in order. None at all means the sun stays up, or stays down. */
export function sunEvents(from: Date | number, to: Date | number, place: SunPlace): SunEvent[] {
  const [a, b] = [Number(from), Number(to)];
  const out: SunEvent[] = [];
  const step = 300000;
  let up = isSunUp(a, place);
  for (let t = a; t < b; t += step) {
    const next = Math.min(b, t + step);
    const then = isSunUp(next, place);
    if (then === up) continue;
    let [lo, hi] = [t, next];
    while (hi - lo > 1000) {
      const mid = (lo + hi) / 2;
      if (isSunUp(mid, place) === up) lo = mid;
      else hi = mid;
    }
    out.push({ kind: then ? "rise" : "set", at: new Date(hi) });
    up = then;
  }
  return out;
}

/** Milliseconds between two instants with the sun up. */
export function daylightIn(from: Date | number, to: Date | number, place: SunPlace): number {
  let sum = 0;
  let since = Number(from);
  let up = isSunUp(since, place);
  for (const e of [...sunEvents(from, to, place), { at: new Date(Number(to)) }]) {
    if (up) sum += e.at.getTime() - since;
    since = e.at.getTime();
    up = !up;
  }
  return sum;
}
