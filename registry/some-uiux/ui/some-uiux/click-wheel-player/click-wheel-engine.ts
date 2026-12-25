/*
 * The pure parts of Click Wheel Player: the library model, the menus as data, ring geometry and wheel acceleration.
 * No React and no DOM, so the rules can be read (and tested) on their own.
 */

export interface WheelTrack {
  id: string;
  title: string;
  artist: string;
  album?: string;
  /** Length in seconds. Used for the clock when there is no src, and until the audio reports its own length. */
  duration: number;
  /** An audio file to play. Without it the player runs a silent clock for the track's duration. */
  src?: string;
}

export interface WheelPlaylist {
  id: string;
  name: string;
  /** Track ids in play order. */
  trackIds: string[];
}

export type RepeatMode = "off" | "one" | "all";

export interface WheelSettings {
  shuffle: boolean;
  repeat: RepeatMode;
  clicks: boolean;
}

/** What choosing a row does. */
export type RowAction = { type: "open"; menu: string } | { type: "play"; queue: string[]; at: number } | { type: "shuffle-all" } | { type: "setting"; key: keyof WheelSettings } | { type: "now" };

export interface MenuRow {
  id: string;
  label: string;
  /** A value shown at the end of the row (a setting, a count). */
  detail?: string;
  /** Opens another list: drawn with a chevron. */
  more?: boolean;
  action: RowAction;
}

export interface Menu {
  title: string;
  rows: MenuRow[];
}

export interface Catalog {
  songs: WheelTrack[];
  artists: { name: string; trackIds: string[] }[];
  playlists: WheelPlaylist[];
  byId: Map<string, WheelTrack>;
}

/* Adapted from ncdai/chanhdai.com (MIT, © 2026 Chánh Đại) src/registry/components/ipod-classic/lib/wheel-gesture.ts,
   lib/acceleration.ts and lib/menu.ts @a9d52ba. */

const byName = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base" });

export function createCatalog(tracks: WheelTrack[], playlists: WheelPlaylist[] = []): Catalog {
  const byId = new Map(tracks.map((t) => [t.id, t]));
  const songs = [...tracks].sort((a, b) => byName(a.title, b.title));
  const artistMap = new Map<string, string[]>();
  for (const s of songs) artistMap.set(s.artist, [...(artistMap.get(s.artist) ?? []), s.id]);
  const artists = [...artistMap.entries()].map(([name, trackIds]) => ({ name, trackIds })).sort((a, b) => byName(a.name, b.name));
  return { songs, artists, playlists: playlists.map((p) => ({ ...p, trackIds: p.trackIds.filter((id) => byId.has(id)) })), byId };
}

const REPEAT_LABEL: Record<RepeatMode, string> = { off: "Off", one: "One", all: "All" };

/** The rows of a menu. Ids: root, songs, artists, artist:<name>, playlists, playlist:<id>, settings. */
export function buildMenu(id: string, catalog: Catalog, settings: WheelSettings, hasQueue: boolean, rootTitle: string): Menu {
  const songRows = (ids: string[], prefix: string): MenuRow[] =>
    ids.map((tid, at) => {
      const t = catalog.byId.get(tid);
      return { id: `${prefix}:${tid}`, label: t?.title ?? tid, action: { type: "play", queue: ids, at } };
    });
  if (id === "songs") return { title: "Songs", rows: songRows(catalog.songs.map((s) => s.id), "s") };
  if (id === "artists") return { title: "Artists", rows: catalog.artists.map((a) => ({ id: `a:${a.name}`, label: a.name, more: true, action: { type: "open", menu: `artist:${a.name}` } })) };
  if (id.startsWith("artist:")) {
    const name = id.slice(7);
    return { title: name, rows: songRows(catalog.artists.find((a) => a.name === name)?.trackIds ?? [], "as") };
  }
  if (id === "playlists") return { title: "Playlists", rows: catalog.playlists.map((p) => ({ id: `p:${p.id}`, label: p.name, more: true, action: { type: "open", menu: `playlist:${p.id}` } })) };
  if (id.startsWith("playlist:")) {
    const p = catalog.playlists.find((x) => x.id === id.slice(9));
    return { title: p?.name ?? "Playlist", rows: songRows(p?.trackIds ?? [], "ps") };
  }
  if (id === "settings")
    return {
      title: "Settings",
      rows: [
        { id: "shuffle", label: "Shuffle", detail: settings.shuffle ? "On" : "Off", action: { type: "setting", key: "shuffle" } },
        { id: "repeat", label: "Repeat", detail: REPEAT_LABEL[settings.repeat], action: { type: "setting", key: "repeat" } },
        { id: "clicks", label: "Clicks", detail: settings.clicks ? "On" : "Off", action: { type: "setting", key: "clicks" } },
      ],
    };
  const rows: MenuRow[] = [
    { id: "songs", label: "Songs", more: true, action: { type: "open", menu: "songs" } },
    { id: "artists", label: "Artists", more: true, action: { type: "open", menu: "artists" } },
  ];
  if (catalog.playlists.length) rows.push({ id: "playlists", label: "Playlists", more: true, action: { type: "open", menu: "playlists" } });
  rows.push({ id: "shuffle-all", label: "Shuffle songs", action: { type: "shuffle-all" } });
  rows.push({ id: "settings", label: "Settings", more: true, action: { type: "open", menu: "settings" } });
  if (hasQueue) rows.push({ id: "now", label: "Now playing", more: true, action: { type: "now" } });
  return { title: rootTitle, rows };
}

export const nextRepeat = (r: RepeatMode): RepeatMode => (r === "off" ? "all" : r === "all" ? "one" : "off");

/** A play order: the chosen track first, then the rest shuffled (seeded, so a replay of the same queue is stable). */
export function shuffled(ids: string[], first: number, seed: number): string[] {
  const rest = ids.filter((_, i) => i !== first);
  // A scrambled start, so small consecutive seeds do not give near-identical first draws.
  let s = (Math.imul(seed + 1, 2654435761) >>> 0) % 2147483646 + 1;
  for (let i = rest.length - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return first >= 0 && first < ids.length ? [ids[first], ...rest] : rest;
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/* ── Ring geometry ── */

/** Degrees of wheel rotation per list row, and per volume or seek step. */
export const STEP_DEGREES = 15;
export const VOLUME_DEGREES = 6;
/** Reversing needs this much travel, so jitter at the turn does not tick back. */
export const REVERSE_DEGREES = 8;
/** The centre button's radius as a share of the wheel's. */
export const CENTER_RATIO = 0.36;

/** Shortest signed turn from `from` to `to` in degrees, -180..180 (clockwise positive on screen). */
export function angleDelta(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

export const angleOf = (x: number, y: number) => (Math.atan2(y, x) * 180) / Math.PI;

export type RingButton = "back" | "next" | "play" | "previous";

/** Which ring button sits under a point, by angle: top back, right next, bottom play, left previous. */
export function quadrant(x: number, y: number): RingButton {
  const a = angleOf(x, y);
  if (a >= -135 && a < -45) return "back";
  if (a >= -45 && a < 45) return "next";
  if (a >= 45 && a < 135) return "play";
  return "previous";
}

/**
 * Rows per step for a turning wheel: a steady fast spin climbs a tier every half second, so a long list can be
 * crossed quickly while a slow turn always moves one row.
 */
export function createAccelerator(tiers: readonly number[] = [1, 2, 3, 5, 8]) {
  let since: number | null = null;
  let last = 0;
  return {
    next(speed: number, now: number) {
      if (now - last > 250) since = null;
      last = now;
      if (speed < 220) {
        since = null;
        return tiers[0];
      }
      since ??= now;
      return tiers[Math.min(tiers.length - 1, Math.floor((now - since) / 500))];
    },
    reset() {
      since = null;
    },
  };
}
