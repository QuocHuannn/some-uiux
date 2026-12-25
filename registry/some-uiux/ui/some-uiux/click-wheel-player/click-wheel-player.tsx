"use client";
/* Adapted from ncdai/chanhdai.com (MIT, © 2026 Chánh Đại) src/registry/components/ipod-classic/ipod-classic.tsx,
   components/click-wheel.tsx, components/screen.tsx, components/now-playing.tsx and lib/click-sound.ts @a9d52ba. */

/**
 * ClickWheelPlayer: a pocket music player you drive with a scroll wheel. Circle a finger or the mouse round the ring
 * and the highlighted row walks through the menu with a soft tick per row (faster the longer you spin), press the
 * centre to choose, the top of the ring to go back, the sides for the previous and next track (hold them to rewind
 * or fast-forward) and the bottom to play or pause. On the Now playing screen the wheel sets the volume, and a press
 * of the centre turns it into a scrubber for the song.
 *
 * Our own object: a landscape body with the screen beside the wheel, drawn with the kit's glyphs and four body tints.
 * The menus are Songs, Artists, Playlists, Shuffle songs, Settings (shuffle, repeat, clicks) and Now playing.
 * Tracks with a `src` play through one audio element; tracks without one run a silent clock for their duration, so
 * a demo needs no audio files.
 *
 * Keyboard: the wheel is one Tab stop (ArrowUp / ArrowDown turn it, ArrowRight or Enter choose, ArrowLeft, Escape or
 * Backspace go back, Space plays or pauses, PageUp / PageDown skip tracks), and each ring button is a real button too,
 * where holding Enter or Space on previous or next rewinds or fast-forwards like holding it with a finger. Rows,
 * volume, scrubbing and playback are announced politely, only for your own actions.
 *
 * The wheel takes every press on its ring: a press that turns scrolls, a press that does not is a tap on the button
 * under it, and a hold on a side seeks. Pointer capture keeps a turn going outside the ring; losing it ends the turn
 * without a tap. The clock redraws four times a second only while playing, on screen and in a visible tab.
 *
 * Changes from the source: no jotai store, no CSS module and no trade dress (not a replica of any device: a
 * landscape body, our own screen and glyphs), React state instead of an engine class, no game, no crossfade (one
 * audio element), a silent clock for tracks without audio, named ring buttons with press-and-hold from the keyboard,
 * and announcements for screen readers.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useInView, usePageVisible, useReducedMotion } from "../illustrations/use-in-view";
import {
  CENTER_RATIO,
  REVERSE_DEGREES,
  STEP_DEGREES,
  VOLUME_DEGREES,
  angleDelta,
  angleOf,
  buildMenu,
  createAccelerator,
  createCatalog,
  formatTime,
  nextRepeat,
  quadrant,
  shuffled,
  type RingButton,
  type WheelPlaylist,
  type WheelSettings,
  type WheelTrack,
} from "./click-wheel-engine";

export type { WheelPlaylist, WheelSettings, WheelTrack };

export type WheelTint = "sage" | "chalk" | "graphite" | "coral";

export interface ClickWheelPlayerProps {
  tracks: WheelTrack[];
  playlists?: WheelPlaylist[];
  /** Title of the top menu. Default "Music". */
  title?: string;
  /** Body colour. Default "sage". */
  tint?: WheelTint;
  /** Starting shuffle, repeat and click settings. Clicks default on. */
  defaultSettings?: Partial<WheelSettings>;
  /** Starting volume, 0 to 100. Default 60. */
  defaultVolume?: number;
  /** Called when the playing track changes (null when playback stops at the end). */
  onTrackChange?: (track: WheelTrack | null) => void;
  /** Accessible name of the player. Default "Music player". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

const TINTS: Record<WheelTint, { body: string; edge: string; ring: string; center: string; glyph: string; hi: string; hiInk: string }> = {
  sage: { body: "linear-gradient(160deg, oklch(0.84 0.045 150), oklch(0.72 0.06 152))", edge: "oklch(0.6 0.05 152)", ring: "oklch(0.9 0.03 150)", center: "linear-gradient(160deg, oklch(0.8 0.05 150), oklch(0.74 0.06 152))", glyph: "oklch(0.42 0.05 152)", hi: "oklch(0.82 0.09 150)", hiInk: "oklch(0.22 0.04 152)" },
  chalk: { body: "linear-gradient(160deg, oklch(0.97 0.006 90), oklch(0.9 0.01 85))", edge: "oklch(0.8 0.01 85)", ring: "oklch(0.93 0.006 90)", center: "linear-gradient(160deg, oklch(0.96 0.006 90), oklch(0.89 0.01 85))", glyph: "oklch(0.5 0.01 85)", hi: "oklch(0.86 0.04 85)", hiInk: "oklch(0.22 0.02 85)" },
  graphite: { body: "linear-gradient(160deg, oklch(0.36 0.01 260), oklch(0.25 0.01 260))", edge: "oklch(0.18 0.01 260)", ring: "oklch(0.29 0.01 260)", center: "linear-gradient(160deg, oklch(0.36 0.01 260), oklch(0.27 0.01 260))", glyph: "oklch(0.82 0.01 260)", hi: "oklch(0.78 0.08 200)", hiInk: "oklch(0.2 0.03 220)" },
  coral: { body: "linear-gradient(160deg, oklch(0.78 0.11 35), oklch(0.66 0.13 30))", edge: "oklch(0.55 0.12 30)", ring: "oklch(0.88 0.06 40)", center: "linear-gradient(160deg, oklch(0.76 0.11 35), oklch(0.69 0.12 30))", glyph: "oklch(0.42 0.1 30)", hi: "oklch(0.84 0.1 45)", hiInk: "oklch(0.25 0.06 30)" },
};

const ROWS = 6;
const HOLD_MS = 500;
const SEEK_EVERY = 280;
const SEEK_STEPS = [5, 5, 5, 10, 10, 20];
const OVERLAY_MS = 1600;
const SCRUB_MS = 4000;
const RESTART_AFTER = 3;

type Entry = { menu: string; index: number; top: number };

/* The player's clock. Read only from handlers, timers and effects (the render shows `view`, a copy taken there); the
   React compiler cannot follow that through this many handlers, so the read lives out here. */
const nowMs = () => performance.now();
type Overlay = { kind: "volume" | "scrub"; until: number } | null;

/* ── Click sound: a short burst of decaying noise, like a piezo tick ── */
interface Ticker {
  tick: () => void;
  close: () => void;
}

function createTicker(): Ticker {
  let ctx: AudioContext | null = null;
  let buffer: AudioBuffer | null = null;
  let next = 0;
  return {
    tick() {
      if (typeof window === "undefined" || typeof AudioContext === "undefined") return;
      if (!ctx) {
        ctx = new AudioContext();
        const n = Math.round(ctx.sampleRate * 0.003);
        buffer = ctx.createBuffer(1, n, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let seed = 7;
        for (let i = 0; i < n; i++) {
          seed = (seed * 16807) % 2147483647;
          data[i] = ((seed / 2147483647) * 2 - 1) * 0.6 * Math.exp(-i / (ctx.sampleRate * 0.0007));
        }
      }
      if (ctx.state === "suspended") void ctx.resume().catch(() => {});
      if (!buffer || next - ctx.currentTime > 0.15) return;
      const at = Math.max(ctx.currentTime, next);
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = 0.25;
      src.buffer = buffer;
      src.connect(gain).connect(ctx.destination);
      src.start(at);
      next = at + 0.045;
    },
    close() {
      void ctx?.close().catch(() => {});
      ctx = null;
    },
  };
}

export function ClickWheelPlayer({ tracks, playlists, title = "Music", tint = "sage", defaultSettings, defaultVolume = 60, onTrackChange, label = "Music player", className, style }: ClickWheelPlayerProps) {
  const uid = useId();
  const t = TINTS[tint];
  const catalog = useMemo(() => createCatalog(tracks, playlists), [tracks, playlists]);
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const rootRef = useRef<HTMLDivElement>(null);
  const inView = useInView(rootRef);

  const [stack, setStack] = useState<Entry[]>([{ menu: "root", index: 0, top: 0 }]);
  const [settings, setSettings] = useState<WheelSettings>({ shuffle: false, repeat: "off", clicks: true, ...defaultSettings });
  const [queue, setQueue] = useState<string[]>([]);
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(Math.max(0, Math.min(100, defaultVolume)));
  const [overlay, setOverlay] = useState<Overlay>(null);
  // The clock as last read: written from events and the redraw timer, never read from refs during render.
  const [view, setView] = useState({ now: 0, length: 0 });
  const [announcement, setAnnouncement] = useState("");
  const [slide, setSlide] = useState(0);

  const clock = useRef<{ base: number; startedAt: number | null }>({ base: 0, startedAt: null });
  const audio = useRef<HTMLAudioElement | null>(null);
  const ticker = useRef<Ticker | null>(null);
  const accel = useRef(createAccelerator());
  const announceTimer = useRef(0);
  const screen = useRef<HTMLDivElement>(null);
  const slideDir = useRef<1 | -1>(1);
  const seed = useRef(1);
  // The audio element and the redraw timer outlive renders; they reach the latest track logic through this.
  const onEnded = useRef<() => void>(() => {});

  const current = stack[stack.length - 1];
  const onNow = current.menu === "now";
  const track = queue.length ? (catalog.byId.get(queue[pos]) ?? null) : null;
  const menu = onNow ? null : buildMenu(current.menu, catalog, settings, queue.length > 0, title);

  // Latest values for timers and listeners that outlive a render.
  const live = useRef({ track, queue, pos, playing, settings, volume, stack, menu, overlay });
  useEffect(() => {
    live.current = { track, queue, pos, playing, settings, volume, stack, menu, overlay };
  });
  const report = useRef(onTrackChange);
  useEffect(() => {
    report.current = onTrackChange;
  });

  /* ── Clock and audio ── */
  const elapsed = () => {
    const tr = live.current.track;
    if (tr?.src && audio.current) return audio.current.currentTime;
    const c = clock.current;
    return c.base + (c.startedAt !== null ? (nowMs() - c.startedAt) / 1000 : 0);
  };
  const lengthOf = (tr: WheelTrack | null) => {
    const a = audio.current;
    return tr?.src && a && Number.isFinite(a.duration) && a.duration > 0 ? a.duration : (tr?.duration ?? 0);
  };
  const ensureAudio = () => {
    if (!audio.current && typeof Audio !== "undefined") {
      audio.current = new Audio();
      audio.current.preload = "auto";
      audio.current.addEventListener("ended", () => onEnded.current());
      audio.current.addEventListener("loadedmetadata", () => refresh());
    }
    return audio.current;
  };

  const refresh = () => {
    const tr = live.current.track;
    setView({ now: tr ? Math.min(elapsed(), lengthOf(tr)) : 0, length: lengthOf(tr) });
  };

  /** Starts the sound. A start that was cut off by a pause or another track says nothing about what plays now. */
  const sound = (a: HTMLAudioElement) =>
    void a.play().catch((e: unknown) => {
      if (!(e instanceof DOMException && e.name === "AbortError")) setPlaying(false);
    });

  const startTrack = (q: string[], at: number, play: boolean) => {
    const tr = catalog.byId.get(q[at]) ?? null;
    clock.current = { base: 0, startedAt: play ? nowMs() : null };
    const a = tr?.src ? ensureAudio() : audio.current;
    if (a) {
      if (tr?.src) {
        if (a.getAttribute("src") !== tr.src) a.src = tr.src;
        a.currentTime = 0;
        a.volume = live.current.volume / 100;
        if (play) sound(a);
        else a.pause();
      } else a.pause();
    }
    setQueue(q);
    setPos(at);
    setPlaying(play);
    setView({ now: 0, length: tr?.duration ?? 0 });
    report.current?.(tr);
  };

  const setPlay = (play: boolean) => {
    const { track: tr, playing: was } = live.current;
    if (!tr || play === was) return;
    const c = clock.current;
    if (play) c.startedAt = nowMs();
    else {
      c.base = elapsed();
      c.startedAt = null;
    }
    if (tr.src && audio.current) {
      if (play) sound(audio.current);
      else audio.current.pause();
    }
    setPlaying(play);
    say(play ? `Playing ${tr.title} by ${tr.artist}` : "Paused");
  };

  const seekTo = (s: number) => {
    const tr = live.current.track;
    if (!tr) return;
    const v = Math.max(0, Math.min(lengthOf(tr) - 0.25, s));
    if (tr.src && audio.current) audio.current.currentTime = v;
    clock.current = { base: v, startedAt: live.current.playing ? nowMs() : null };
    refresh();
  };

  /** Next (by +1) or previous (by -1); `auto` when a track ran out. */
  const advance = (by: 1 | -1, auto = false) => {
    const { queue: q, pos: p, settings: st, playing: pl } = live.current;
    if (!q.length) return;
    if (by === -1 && elapsed() > RESTART_AFTER) return seekTo(0);
    if (auto && st.repeat === "one") return startTrack(q, p, true);
    let n = p + by;
    if (n >= q.length) {
      if (st.repeat === "all") n = 0;
      else if (auto) {
        // The queue ran out: stop on the last track, at its start.
        startTrack(q, p, false);
        say("End of the queue");
        return;
      } else n = q.length - 1;
    }
    if (n < 0) n = st.repeat === "all" ? q.length - 1 : 0;
    startTrack(q, n, auto ? true : pl);
    const tr = catalog.byId.get(q[n]);
    if (tr && !auto) say(`${tr.title} by ${tr.artist}`);
  };

  // The display redraws while playing, on screen and visible; a silent track that runs out moves on.
  useEffect(() => {
    if (!playing || !visible || !inView) return;
    const id = window.setInterval(() => {
      const tr = live.current.track;
      if (tr && !tr.src && elapsed() >= tr.duration) onEnded.current();
      else refresh();
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, visible, inView]);

  // Overlays (volume, scrubber) leave on their own.
  useEffect(() => {
    if (!overlay) return;
    const id = window.setTimeout(() => setOverlay(null), Math.max(0, overlay.until - nowMs()));
    return () => clearTimeout(id);
  }, [overlay]);

  useEffect(
    () => () => {
      audio.current?.pause();
      audio.current?.removeAttribute("src");
      ticker.current?.close();
      clearTimeout(announceTimer.current);
    },
    [],
  );

  // A list that shrinks (new tracks) keeps the highlight inside it.
  const rowsLen = menu?.rows.length ?? 0;
  const index = Math.min(current.index, Math.max(0, rowsLen - 1));
  const top = Math.max(0, Math.min(current.top, Math.max(0, rowsLen - ROWS), index));

  /* ── Feedback ── */
  const tick = () => {
    if (!live.current.settings.clicks) return;
    ticker.current ??= createTicker();
    ticker.current.tick();
  };
  const say = (text: string, delay = 0) => {
    clearTimeout(announceTimer.current);
    // The same words twice in a row must still be read, so the region is emptied first.
    announceTimer.current = window.setTimeout(() => {
      setAnnouncement("");
      requestAnimationFrame(() => setAnnouncement(text));
    }, delay);
  };
  const playSlide = (dir: 1 | -1) => {
    if (reduced) return;
    slideDir.current = dir;
    setSlide((s) => s + 1);
  };
  // The screen is re-keyed per slide, so the new screen (not the one leaving) slides in, once it is in the DOM.
  useLayoutEffect(() => {
    if (!slide) return;
    screen.current?.animate?.([{ transform: `translateX(${slideDir.current * 18}%)`, opacity: 0.2 }, { transform: "translateX(0)", opacity: 1 }], { duration: 200, easing: "cubic-bezier(0.2, 0, 0, 1)" });
  }, [slide]);
  useEffect(() => {
    onEnded.current = () => advance(1, true);
  });

  /* ── Wheel actions ── */
  const step = (by: number) => {
    const { stack: sk, menu: m, overlay: ov, volume: vol, track: tr } = live.current;
    const top0 = sk[sk.length - 1];
    if (top0.menu === "now") {
      if (!tr) return;
      if (ov?.kind === "scrub") {
        seekTo(elapsed() + by * 2);
        setOverlay({ kind: "scrub", until: nowMs() + SCRUB_MS });
        tick();
        say(`${formatTime(elapsed())} of ${formatTime(lengthOf(tr))}`, 300);
        return;
      }
      const v = Math.max(0, Math.min(100, vol + by * 2));
      if (v !== vol) tick();
      // Kept in the live copy at once: several wheel steps can land before the next render.
      live.current.volume = v;
      setVolume(v);
      if (audio.current) audio.current.volume = v / 100;
      setOverlay({ kind: "volume", until: nowMs() + OVERLAY_MS });
      say(`Volume ${v}%`, 300);
      return;
    }
    if (!m || !m.rows.length) return;
    const n = Math.max(0, Math.min(m.rows.length - 1, top0.index + by));
    if (n === top0.index) return;
    tick();
    const t0 = Math.max(0, Math.min(top0.top, m.rows.length - ROWS));
    const nextTop = n < t0 ? n : n >= t0 + ROWS ? n - ROWS + 1 : t0;
    const nextStack = [...sk.slice(0, -1), { ...top0, index: n, top: nextTop }];
    live.current.stack = nextStack;
    setStack(nextStack);
    say(`${m.rows[n].label}${m.rows[n].detail ? `, ${m.rows[n].detail}` : ""}, ${n + 1} of ${m.rows.length}`, 250);
  };

  const openMenu = (menuId: string) => {
    const m = menuId === "now" ? null : buildMenu(menuId, catalog, live.current.settings, live.current.queue.length > 0, title);
    setStack((s) => [...s, { menu: menuId, index: 0, top: 0 }]);
    playSlide(1);
    if (m) say(`${m.title}, ${m.rows.length} ${m.rows.length === 1 ? "item" : "items"}`);
    else if (live.current.track) say(`Now playing ${live.current.track.title} by ${live.current.track.artist}`);
  };

  const select = () => {
    const { stack: sk, menu: m, overlay: ov, settings: st, track: tr } = live.current;
    const top0 = sk[sk.length - 1];
    tick();
    if (top0.menu === "now") {
      if (!tr) return;
      const scrub = ov?.kind !== "scrub";
      setOverlay(scrub ? { kind: "scrub", until: nowMs() + SCRUB_MS } : null);
      say(scrub ? "Scrubbing. Turn the wheel to move through the song." : "Volume");
      return;
    }
    const row = m?.rows[Math.min(top0.index, m.rows.length - 1)];
    if (!row) return;
    const a = row.action;
    if (a.type === "open") openMenu(a.menu);
    else if (a.type === "now") openMenu("now");
    else if (a.type === "play" || a.type === "shuffle-all") {
      const ids = a.type === "play" ? a.queue : catalog.songs.map((s) => s.id);
      if (!ids.length) return;
      seed.current += 1;
      const shuffle = a.type === "shuffle-all" || st.shuffle;
      const q = shuffle ? shuffled(ids, a.type === "play" ? a.at : -1, seed.current) : ids;
      startTrack(q, shuffle ? 0 : a.type === "play" ? a.at : 0, true);
      const first = catalog.byId.get(q[shuffle ? 0 : a.type === "play" ? a.at : 0]);
      setStack((s) => [...s, { menu: "now", index: 0, top: 0 }]);
      playSlide(1);
      if (first) say(`Playing ${first.title} by ${first.artist}`);
    } else if (a.type === "setting") {
      const next: WheelSettings = { ...st, [a.key]: a.key === "repeat" ? nextRepeat(st.repeat) : !st[a.key] };
      setSettings(next);
      const word = a.key === "repeat" ? next.repeat : next[a.key] ? "on" : "off";
      say(`${row.label} ${word}`);
    }
  };

  const back = () => {
    const { stack: sk, overlay: ov } = live.current;
    if (ov?.kind === "scrub") {
      setOverlay(null);
      say("Volume");
      return true;
    }
    if (sk.length <= 1) return false;
    tick();
    const prev = sk[sk.length - 2];
    setStack(sk.slice(0, -1));
    playSlide(-1);
    const m = prev.menu === "now" ? null : buildMenu(prev.menu, catalog, live.current.settings, live.current.queue.length > 0, title);
    if (m) say(`${m.title}, ${m.rows[prev.index]?.label ?? ""}`);
    return true;
  };

  const playPause = () => {
    tick();
    const { track: tr, queue: q, playing: pl } = live.current;
    if (!tr && !q.length) {
      // Nothing loaded yet: play the whole library, from the top or shuffled as Settings say.
      const all = catalog.songs.map((s) => s.id);
      if (!all.length) return;
      seed.current += 1;
      const ids = live.current.settings.shuffle ? shuffled(all, -1, seed.current) : all;
      startTrack(ids, 0, true);
      const first = catalog.byId.get(ids[0]);
      if (first) say(`Playing ${first.title} by ${first.artist}`);
      return;
    }
    setPlay(!pl);
  };

  /* ── Hold to seek (pointer on a side of the ring, or Enter / Space held on the side buttons) ── */
  const hold = useRef<{ timer: number; repeat: number; count: number; fired: boolean } | null>(null);
  const startHold = (dir: 1 | -1) => {
    stopHold();
    const h = { timer: 0, repeat: 0, count: 0, fired: false };
    hold.current = h;
    h.timer = window.setTimeout(() => {
      if (!live.current.track) return;
      h.fired = true;
      const go = () => {
        const s = SEEK_STEPS[Math.min(SEEK_STEPS.length - 1, h.count++)];
        seekTo(elapsed() + dir * s);
        tick();
      };
      go();
      h.repeat = window.setInterval(go, SEEK_EVERY);
      say(dir === 1 ? "Fast-forwarding" : "Rewinding");
    }, HOLD_MS);
  };
  const stopHold = () => {
    const h = hold.current;
    if (!h) return false;
    clearTimeout(h.timer);
    clearInterval(h.repeat);
    hold.current = null;
    if (h.fired && live.current.track) say(`${formatTime(elapsed())} of ${formatTime(lengthOf(live.current.track))}`);
    return h.fired;
  };
  useEffect(() => () => void stopHold(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const press = (b: "back" | "next" | "previous" | "play") => {
    if (b === "back") {
      if (!back()) tick();
    } else if (b === "play") playPause();
    else {
      tick();
      advance(b === "next" ? 1 : -1);
    }
  };

  /* ── Ring gesture ── */
  const ring = useRef<HTMLDivElement>(null);
  const turn = useRef<{ id: number; last: number; t: number; acc: number; pre: number; travel: number; moved: boolean; quad: RingButton; dir: 0 | 1 | -1; reverse: number } | null>(null);

  const geometry = (e: { clientX: number; clientY: number }) => {
    const r = ring.current!.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    return { x, y, dist: Math.hypot(x, y) / (r.width / 2) };
  };
  const onRingDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || turn.current) return;
    const g = geometry(e);
    if (g.dist > 1.02 || g.dist < CENTER_RATIO) return;
    e.preventDefault();
    ring.current?.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    const quad = quadrant(g.x, g.y);
    turn.current = { id: e.pointerId, last: angleOf(g.x, g.y), t: e.timeStamp, acc: 0, pre: 0, travel: 0, moved: false, quad, dir: 0, reverse: 0 };
    if (quad === "next" || quad === "previous") startHold(quad === "next" ? 1 : -1);
  };
  const onRingMove = (e: PointerEvent<HTMLDivElement>) => {
    const tr = turn.current;
    if (!tr || tr.id !== e.pointerId) return;
    if (e.pointerType === "mouse" && (e.buttons & 1) === 0) return endTurn(e, false);
    const g = geometry(e);
    // Too close to the centre to read an angle.
    if (g.dist < 0.12) return;
    const a = angleOf(g.x, g.y);
    const d = angleDelta(tr.last, a);
    const dt = Math.max(1, e.timeStamp - tr.t);
    tr.last = a;
    tr.t = e.timeStamp;
    tr.travel += Math.abs(d);
    if (!tr.moved) {
      // The first few degrees only decide that this is a turn, not a tap; they still count toward the turn.
      tr.pre += d;
      if (tr.travel <= 10) return;
      tr.moved = true;
      if (hold.current && !hold.current.fired) stopHold();
      if (hold.current?.fired) return;
      tr.dir = tr.pre > 0 ? 1 : -1;
      tr.acc = tr.pre - d;
    }
    if (hold.current?.fired ?? false) return;
    const sign = d > 0 ? 1 : -1;
    if (tr.dir !== 0 && sign !== tr.dir) {
      tr.reverse += Math.abs(d);
      if (tr.reverse < REVERSE_DEGREES) return;
      tr.acc = 0;
    }
    tr.reverse = 0;
    tr.dir = sign;
    tr.acc += d;
    const nowScreen = live.current.stack[live.current.stack.length - 1].menu === "now";
    const per = nowScreen && live.current.overlay?.kind !== "scrub" ? VOLUME_DEGREES : STEP_DEGREES;
    const speed = (Math.abs(d) / dt) * 1000;
    let steps = 0;
    // Half a degree of slack, so a turn of exactly 90° gives its full six rows despite rounding.
    while (Math.abs(tr.acc) >= per - 0.5) {
      tr.acc -= sign * per;
      steps += nowScreen ? 1 : accel.current.next(speed, e.timeStamp);
    }
    if (steps) step(sign * steps);
  };
  const endTurn = (e: PointerEvent<HTMLDivElement>, tap: boolean) => {
    const tr = turn.current;
    if (!tr || tr.id !== e.pointerId) return;
    turn.current = null;
    accel.current.reset();
    const held = stopHold();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (tap && !tr.moved && !held) press(tr.quad);
  };

  const onRingKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key;
    if (k === "ArrowDown" || k === "ArrowUp") {
      // Lists move down with ArrowDown; the volume goes up with ArrowUp, like any slider.
      const volume = live.current.stack[live.current.stack.length - 1].menu === "now" && live.current.overlay?.kind !== "scrub";
      step((k === "ArrowDown") !== volume ? 1 : -1);
    }
    else if (k === "ArrowRight" || k === "Enter") select();
    else if (k === "ArrowLeft" || k === "Backspace") back();
    else if (k === "Escape") {
      // At the top menu Escape is left to the page (a dialog around the player, say).
      if (!back()) return;
    } else if (k === " ") playPause();
    else if (k === "PageDown" || k === "PageUp") {
      tick();
      advance(k === "PageDown" ? 1 : -1);
    } else return;
    e.preventDefault();
    e.stopPropagation();
  };

  // Enter or Space held on previous / next seeks; a short press skips.
  const sideKeyDown = (e: KeyboardEvent<HTMLButtonElement>, dir: 1 | -1) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (!e.repeat && !hold.current) startHold(dir);
  };
  const sideKeyUp = (e: KeyboardEvent<HTMLButtonElement>, dir: 1 | -1) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (!hold.current) return;
    if (!stopHold()) press(dir === 1 ? "next" : "previous");
  };

  /* ── Render ── */
  const { now, length } = track ? view : { now: 0, length: 0 };
  const statusTitle = onNow ? "Now playing" : (menu?.title ?? title);
  const hintId = `${uid}-hint`;
  const bar = overlay?.kind === "volume" ? volume / 100 : length ? now / length : 0;

  return (
    <div ref={rootRef} role="group" aria-label={label} className={cn("@container/cw w-full max-w-[420px]", className)} style={style}>
      <div
        className="relative grid aspect-[42/24] w-full grid-cols-[54%_1fr] items-center gap-[4%] rounded-[9cqw] p-[4.5%] shadow-[0_1px_0_rgb(255_255_255/0.35)_inset,0_18px_40px_-18px_rgb(0_0_0/0.45),0_2px_6px_rgb(0_0_0/0.12)]"
        style={{ background: t.body, outline: `1px solid ${t.edge}`, outlineOffset: -1 }}
      >
        {/* Screen */}
        <div aria-hidden className="relative h-full overflow-hidden rounded-[3.2cqw] bg-[oklch(0.2_0.012_250)] p-[2.2cqw] text-[oklch(0.95_0.005_250)] shadow-[inset_0_2px_6px_rgb(0_0_0/0.6)] ring-1 ring-black/40">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 px-[1.2cqw] pb-[1cqw] text-[clamp(9px,2.7cqw,11.5px)] font-semibold tracking-wide">
            <span className="truncate">{statusTitle}</span>
            <span className="flex shrink-0 items-center gap-1 opacity-80">
              {settings.shuffle && <Glyph name="shuffle" className="size-[2.8cqw]" />}
              {settings.repeat !== "off" && <Glyph name={settings.repeat === "one" ? "repeat-one" : "repeat"} className="size-[2.8cqw]" />}
              {track && <Glyph name={playing ? "play" : "pause"} className="size-[2.6cqw]" />}
            </span>
          </div>
          <div ref={screen} key={slide} className="absolute inset-x-[2.2cqw] top-[8.4cqw] bottom-[2.2cqw]">
            {menu && (
              <ul className="flex flex-col">
                {menu.rows.slice(top, top + ROWS).map((row, i) => {
                  const on = top + i === index;
                  return (
                    <li
                      key={row.id}
                      className="flex h-[6.1cqw] items-center justify-between gap-2 rounded-[1.4cqw] px-[1.6cqw] text-[clamp(10px,3.2cqw,13.5px)]"
                      style={on ? { background: t.hi, color: t.hiInk } : undefined}
                    >
                      <span className="truncate">{row.label}</span>
                      {row.detail ? <span className="shrink-0 opacity-70">{row.detail}</span> : row.more ? <Glyph name="chevron" className="size-[2.8cqw] shrink-0 opacity-70" /> : null}
                    </li>
                  );
                })}
                {menu.rows.length === 0 && <li className="px-[1.6cqw] pt-[2cqw] text-[clamp(10px,3cqw,13px)] opacity-60">Nothing here yet</li>}
              </ul>
            )}
            {onNow && (
              <div className="flex h-full flex-col justify-between px-[1.2cqw]">
                {track ? (
                  <>
                    <div className="min-w-0">
                      <p className="text-[clamp(9px,2.6cqw,11px)] tabular-nums opacity-60">
                        {pos + 1} of {queue.length}
                      </p>
                      <p className="mt-[0.8cqw] truncate text-[clamp(11px,3.6cqw,15px)] font-semibold">{track.title}</p>
                      <p className="truncate text-[clamp(10px,3.1cqw,13px)] opacity-80">{track.artist}</p>
                      {track.album && <p className="truncate text-[clamp(10px,3.1cqw,13px)] opacity-55">{track.album}</p>}
                    </div>
                    <div>
                      <div className="flex items-center gap-[1.4cqw]">
                        {overlay?.kind === "volume" && <Glyph name="volume" className="size-[3cqw] shrink-0 opacity-80" />}
                        <div className="relative h-[1.5cqw] flex-1 rounded-full bg-white/15">
                          <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(bar * 100).toFixed(2)}%`, background: t.hi }} />
                          {overlay?.kind === "scrub" && <div className="absolute top-1/2 size-[2.6cqw] -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[0.4cqw] bg-white" style={{ left: `${(bar * 100).toFixed(2)}%` }} />}
                        </div>
                      </div>
                      <div className="mt-[1cqw] flex justify-between text-[clamp(9px,2.6cqw,11px)] tabular-nums opacity-70">
                        {overlay?.kind === "volume" ? (
                          <>
                            <span>Volume</span>
                            <span>{volume}%</span>
                          </>
                        ) : (
                          <>
                            <span>{formatTime(now)}</span>
                            <span>-{formatTime(length - now)}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="pt-[2cqw] text-[clamp(10px,3cqw,13px)] opacity-60">Nothing playing</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Wheel */}
        <div className="relative aspect-square w-full justify-self-center" style={{ maxHeight: "100%" }}>
          <div
            ref={ring}
            tabIndex={0}
            // A widget with its own keys: screen readers pass the arrows through instead of reading the page with them.
            role="application"
            aria-roledescription="scroll wheel"
            aria-label="Wheel"
            aria-describedby={hintId}
            onPointerDown={onRingDown}
            onPointerMove={onRingMove}
            onPointerUp={(e) => endTurn(e, true)}
            onPointerCancel={(e) => endTurn(e, false)}
            onLostPointerCapture={(e) => endTurn(e, false)}
            onKeyDown={onRingKey}
            className="absolute inset-0 touch-none rounded-full outline-none select-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
            style={{ background: t.ring, boxShadow: "inset 0 2px 3px rgb(255 255 255 / 0.35), inset 0 -3px 6px rgb(0 0 0 / 0.12), 0 1px 2px rgb(0 0 0 / 0.15)" }}
          />
          {(
            [
              ["back", "Back", "absolute top-[3%] left-1/2 -translate-x-1/2", "back"],
              ["previous", "Previous track", "absolute top-1/2 left-[3%] -translate-y-1/2", "previous"],
              ["next", "Next track", "absolute top-1/2 right-[3%] -translate-y-1/2", "next"],
              ["play", playing ? "Pause" : "Play", "absolute bottom-[3%] left-1/2 -translate-x-1/2", "playpause"],
            ] as const
          ).map(([b, name, place, glyph]) => (
            <button
              key={b}
              type="button"
              aria-label={name}
              // Pointer presses reach the ring underneath (these buttons let them through); clicks come from the
              // keyboard and assistive technology. Held keys on the side buttons are handled by sideKeys.
              onClick={() => press(b)}
              onKeyDown={b === "next" || b === "previous" ? (e) => sideKeyDown(e, b === "next" ? 1 : -1) : undefined}
              onKeyUp={b === "next" || b === "previous" ? (e) => sideKeyUp(e, b === "next" ? 1 : -1) : undefined}
              onBlur={b === "next" || b === "previous" ? () => void stopHold() : undefined}
              className={cn(place, "pointer-events-none grid size-[22%] place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring")}
              style={{ color: t.glyph }}
            >
              <Glyph name={glyph} className="size-[50%]" />
            </button>
          ))}
          <button
            type="button"
            aria-label={onNow ? (overlay?.kind === "scrub" ? "Back to volume" : "Scrub through the song") : "Select"}
            onClick={select}
            className="absolute top-1/2 left-1/2 size-[36%] -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.97] motion-reduce:active:scale-100"
            style={{ background: t.center, boxShadow: "0 1px 2px rgb(0 0 0 / 0.2), inset 0 1px 1px rgb(255 255 255 / 0.4)" }}
          />
        </div>
      </div>
      <p id={hintId} className="sr-only">
        Up and down arrows turn the wheel, right arrow or Enter chooses, left arrow or Escape goes back, Space plays or pauses, Page Up and Page Down skip tracks.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
    </div>
  );
}

type GlyphName = "back" | "previous" | "next" | "playpause" | "play" | "pause" | "chevron" | "shuffle" | "repeat" | "repeat-one" | "volume";

function Glyph({ name, className }: { name: GlyphName; className?: string }) {
  const fill = { fill: "currentColor", stroke: "none" } as const;
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {name === "back" && <path d="M9 7 4.5 11.5 9 16M5 11.5h9.5a5 5 0 0 1 0 10H12" />}
      {name === "previous" && (
        <>
          <path {...fill} d="M12.5 6.5v11l-7.5-5.5Z" />
          <path {...fill} d="M20 6.5v11l-7.5-5.5Z" />
          <path d="M4 6.5v11" />
        </>
      )}
      {name === "next" && (
        <>
          <path {...fill} d="M11.5 6.5v11l7.5-5.5Z" />
          <path {...fill} d="M4 6.5v11l7.5-5.5Z" />
          <path d="M20 6.5v11" />
        </>
      )}
      {name === "playpause" && (
        <>
          <path {...fill} d="M3.5 6.5v11l7.5-5.5Z" />
          <path d="M15 7v10M20 7v10" />
        </>
      )}
      {name === "play" && <path {...fill} d="M7 5v14l11-7Z" />}
      {name === "pause" && <path d="M8.5 5.5v13M15.5 5.5v13" strokeWidth={3} />}
      {name === "chevron" && <path d="m9 6 6 6-6 6" strokeWidth={2.4} />}
      {name === "shuffle" && <path d="M3 7h3.5c3 0 4.5 10 8 10H21m0 0-3-3m3 3-3 3M3 17h3.5c1.3 0 2.3-1.7 3.2-3.6M21 7h-6.5c-1.3 0-2.3 1.7-3.2 3.6M21 7l-3-3m3 3-3 3" />}
      {(name === "repeat" || name === "repeat-one") && <path d="M4 11V9a3 3 0 0 1 3-3h13m0 0-3-3m3 3-3 3M20 13v2a3 3 0 0 1-3 3H4m0 0 3 3m-3-3 3-3" />}
      {name === "repeat-one" && <path d="M12 10v5" strokeWidth={2.2} />}
      {name === "volume" && <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4ZM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />}
    </svg>
  );
}
