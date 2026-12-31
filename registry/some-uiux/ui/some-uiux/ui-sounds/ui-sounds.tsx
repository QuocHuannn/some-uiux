"use client";
/** @registry name="ui-sounds" type="ui" title="UI Sounds" description="Nine short sounds for an interface, made in code with no audio files: tap, on, off, open, close, tick, success, error and notify. Off until the app or the person turns them on. A provider, a play function, a data attribute that gives buttons and switches their sound as they are, and a small control with volume." */

/*
 * The provider keeps the settings and listens for presses on the way down the tree, so a control needs no wrapper: the
 * attribute `data-su-sound` sits on it or on anything around it. React hands presses in a portal (a menu, a dialog) to
 * the provider too. What a switch sounds like is read from its state after the press, so one that refused stays silent.
 * Reduced motion does not turn the sounds off: some people want one without the other.
 */

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type SyntheticEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Slider } from "../slider";
import { UI_SOUNDS, UI_SOUND_RECIPES, holdUiSounds, notePress, playUiSound, warmUiSounds, type UiSoundName, type UiSoundRecipe } from "./ui-sounds-engine";

export { UI_SOUNDS, UI_SOUND_RECIPES, renderUiSound, uiSoundLength } from "./ui-sounds-engine";
export type { UiSoundName, UiSoundNote, UiSoundRecipe } from "./ui-sounds-engine";

export interface PlayOptions {
  /** Louder or softer than the setting, 0 to 1. Default 1. */
  level?: number;
  /** Also when the tab is hidden, for a message that should call someone back. Default false. */
  background?: boolean;
}

export interface UiSoundApi {
  /** Play a sound. Does nothing while sounds are off, before the first press on the page, or in a hidden tab. */
  play: (name: UiSoundName, options?: PlayOptions) => void;
  enabled: boolean;
  setEnabled: (on: boolean) => void;
  /** 0 to 1. */
  volume: number;
  setVolume: (volume: number) => void;
}

const SILENT: UiSoundApi = { play: () => {}, enabled: false, setEnabled: () => {}, volume: 0.5, setVolume: () => {} };
const UiSoundContext = createContext<UiSoundApi>(SILENT);

/** Play sounds and read or change the settings. Outside a provider it is silent, so a component can always call it. */
export const useUiSound = () => useContext(UiSoundContext);

/* ── The saved choice ── */

const listeners = new Set<() => void>();
const readSaved = (key: string | undefined) => {
  try {
    return key ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
};
const subscribeSaved = (cb: () => void) => {
  listeners.add(cb);
  // Another tab changed it.
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};
function parseSaved(raw: string | null): { on?: boolean; volume?: number } {
  try {
    const v = JSON.parse(raw ?? "{}") as { on?: unknown; volume?: unknown } | null;
    return { on: typeof v?.on === "boolean" ? v.on : undefined, volume: typeof v?.volume === "number" && v.volume >= 0 && v.volume <= 1 ? v.volume : undefined };
  } catch {
    return {};
  }
}

/* ── What a press sounds like ── */

const CONTROL = "button, a[href], summary, select, input:is([type=checkbox],[type=radio],[type=range],[type=button],[type=submit],[type=reset]), [role=button], [role=switch], [role=checkbox], [role=radio], [role=tab], [role=option], [role=menuitem], [role=menuitemcheckbox], [role=menuitemradio]";

/** Controls that are off or busy make no sound. */
const OFF = ":disabled, [aria-disabled=true], [aria-busy=true]";

type State = { kind: "toggle" | "fold" | "pick" | "press"; on: boolean };

function stateOf(el: Element): State {
  const role = el.getAttribute("role");
  if (el.tagName === "SUMMARY") return { kind: "fold", on: !!(el.parentElement as HTMLDetailsElement | null)?.open };
  if (role === "radio" || role === "menuitemradio") return { kind: "pick", on: el.getAttribute("aria-checked") === "true" };
  if (role === "tab" || role === "option") return { kind: "pick", on: el.getAttribute("aria-selected") === "true" };
  const flag = el.getAttribute("aria-checked") ?? el.getAttribute("aria-pressed");
  if (flag !== null) return { kind: "toggle", on: flag === "true" };
  const open = el.getAttribute("aria-expanded");
  if (open !== null) return { kind: "fold", on: open === "true" };
  return { kind: "press", on: false };
}

/** The sound for a control that went from `before` to `after`, or null when nothing came of the press. */
function soundFor(before: State, after: State): UiSoundName | null {
  if (after.kind === "press") return "tap";
  if (before.on === after.on) return after.kind === "fold" ? "tap" : null;
  if (after.kind === "pick") return "tick";
  if (after.kind === "fold") return after.on ? "open" : "close";
  return after.on ? "on" : "off";
}

/** A native box has changed before its click is heard, and only changes when it says so: it is listened to for that instead. */
const isBox = (el: Element | null): el is HTMLInputElement & { type: "checkbox" | "radio" } => el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio");
const isName = (s: string | undefined): s is UiSoundName => (UI_SOUNDS as readonly string[]).includes(s ?? "");
/** Which provider an event belongs to: the innermost, which is the last to see it on the way down. */
const owner = new WeakMap<Event, object>();

/* ── Provider ── */

export interface UiSoundProviderProps {
  children: ReactNode;
  /** Whether sounds play. Default: off, until `setEnabled` or the control turns them on. */
  enabled?: boolean;
  defaultEnabled?: boolean;
  onEnabledChange?: (on: boolean) => void;
  /** 0 to 1. */
  volume?: number;
  defaultVolume?: number;
  onVolumeChange?: (volume: number) => void;
  /** Remember the choice in this browser under this key. Left out, nothing is stored. */
  storageKey?: string;
  /** Give every button, switch and menu inside its sound, without the attribute. `data-su-sound="none"` keeps a part silent. Default false. */
  auto?: boolean;
  /** Your own notes for some of the sounds. An empty list silences one. */
  sounds?: Partial<Record<UiSoundName, UiSoundRecipe>>;
}

/** Holds the settings and gives sound to what is inside. Put it near the top of the app; it draws nothing. */
export function UiSoundProvider({ children, enabled, defaultEnabled = false, onEnabledChange, volume, defaultVolume = 0.5, onVolumeChange, storageKey, auto = false, sounds }: UiSoundProviderProps) {
  const [ownOn, setOwnOn] = useState(defaultEnabled);
  const [ownVolume, setOwnVolume] = useState(defaultVolume);
  const raw = useSyncExternalStore(
    subscribeSaved,
    () => readSaved(storageKey),
    () => null,
  );
  const saved = useMemo(() => parseSaved(raw), [raw]);
  const on = enabled ?? saved.on ?? ownOn;
  const loud = Math.min(1, Math.max(0, volume ?? saved.volume ?? ownVolume));

  // The newest values, for timers and for the stable functions below. Before the effects of what is inside, which may play.
  const now = useRef({ on, loud, sounds, storageKey, onEnabledChange, onVolumeChange });
  useLayoutEffect(() => {
    now.current = { on, loud, sounds, storageKey, onEnabledChange, onVolumeChange };
  });

  useEffect(() => holdUiSounds(), []);

  const save = useCallback((next: { on: boolean; volume: number }) => {
    const key = now.current.storageKey;
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Storage is full or blocked: the choice lasts as long as the page.
    }
    listeners.forEach((l) => l());
  }, []);

  const play = useCallback((name: UiSoundName, { level = 1, background }: PlayOptions = {}) => {
    const n = now.current;
    if (n.on) playUiSound(name, n.sounds?.[name] ?? UI_SOUND_RECIPES[name], { volume: n.loud * level, background });
  }, []);
  const setEnabled = useCallback(
    (next: boolean) => {
      setOwnOn(next);
      save({ on: next, volume: now.current.loud });
      now.current.onEnabledChange?.(next);
    },
    [save],
  );
  const setVolume = useCallback(
    (next: number) => {
      setOwnVolume(next);
      save({ on: now.current.on, volume: next });
      now.current.onVolumeChange?.(next);
    },
    [save],
  );
  const api = useMemo<UiSoundApi>(() => ({ play, enabled: on, setEnabled, volume: loud, setVolume }), [play, on, setEnabled, loud, setVolume]);

  const [me] = useState(() => ({}));
  /** What the control under the finger was before the press: some menus open on the way down. */
  const held = useRef<{ el: Element; state: State } | null>(null);
  const range = useRef<{ el: Element; value: string } | null>(null);
  /** What the press made of a native box, before the page had its say. */
  const box = useRef<{ el: Element; checked: boolean } | null>(null);

  const read = (e: SyntheticEvent): { name: string; el: Element | null } | null => {
    // In a list steered by arrow keys the focus is on the list, and the row is named by it.
    const row = e.type === "keydown" && e.target instanceof Element ? e.target.getAttribute("aria-activedescendant") : null;
    const target = (row && document.getElementById(row)) || e.target;
    if (!(target instanceof Element)) return null;
    const holder = target.closest<HTMLElement>("[data-su-sound]");
    const name = holder?.dataset.suSound || (auto ? "auto" : undefined);
    const el = target.closest(CONTROL);
    // The space between the controls of a group is not a button.
    if (!name || (!el && (!holder || holder.querySelector(CONTROL)))) return null;
    return { name, el };
  };

  /** Once React has drawn what the press did, play what came of it. */
  const listen = (native: Event, name: string, el: Element | null, before: State | null, took = () => true) =>
    setTimeout(() => {
      if (owner.get(native) !== me || !took()) return;
      if (isName(name)) return play(name);
      if (name !== "auto" || !el || !before) return;
      // These say what they do in `onInput`, or have a list of their own.
      if (isBox(el) || el.matches("input[type=range], select")) return;
      const sound = soundFor(before, stateOf(el));
      if (sound) play(sound);
    });

  const onDown = (e: SyntheticEvent) => {
    notePress();
    held.current = null;
    owner.set(e.nativeEvent, me);
    if (!on) return;
    const hit = read(e);
    if (!hit?.el || hit.name === "none") return;
    const state = stateOf(hit.el);
    held.current = { el: hit.el, state };
    warmUiSounds();
    // A control that takes Enter for itself, as menus do, sends no click.
    const native = e.nativeEvent;
    if (native instanceof KeyboardEvent && native.key === "Enter" && !hit.el.matches(OFF)) listen(native, hit.name, hit.el, state, () => native.defaultPrevented);
  };

  const onClick = (e: SyntheticEvent) => {
    const native = e.nativeEvent;
    owner.set(native, me);
    if (!on) return;
    const hit = read(e);
    if (!hit || hit.name === "none") return;
    const { name, el } = hit;
    if (el?.matches(OFF)) return;
    if (isBox(el)) box.current = { el, checked: el.checked };
    const before = el ? (held.current?.el === el ? held.current.state : stateOf(el)) : null;
    held.current = null;
    listen(native, name, el, before);
  };

  // A native range ticks as it passes each step; a native box says when it changed, whether its label was pressed or an arrow key.
  const onInput = (e: SyntheticEvent) => {
    const native = e.nativeEvent;
    const el = e.target;
    owner.set(native, me);
    if (!on || !(el instanceof HTMLInputElement) || !(isBox(el) || el.type === "range")) return;
    const hit = read(e);
    if (!hit || hit.name === "none") return;
    if (isBox(el)) {
      // With a sound by name, the press has played it. Put back by the page, there is nothing to hear.
      if (hit.name !== "auto" || (box.current?.el === el && box.current.checked !== el.checked)) return;
      setTimeout(() => owner.get(native) === me && play(el.type === "radio" ? "tick" : el.checked ? "on" : "off"));
      return;
    }
    if (range.current?.el === el && range.current.value === el.value) return;
    range.current = { el, value: el.value };
    setTimeout(() => owner.get(native) === me && play(isName(hit.name) ? hit.name : "tick"));
  };

  return (
    <UiSoundContext.Provider value={api}>
      <div className="contents" onPointerDownCapture={onDown} onKeyDownCapture={onDown} onClickCapture={onClick} onInputCapture={onInput}>
        {children}
      </div>
    </UiSoundContext.Provider>
  );
}

/* ── Control ── */

const WAVE = "transition-[opacity,translate,scale] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none";

/** A speaker whose waves slip back into it when it is turned off. */
function Speaker({ on, volume }: { on: boolean; volume: number }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-[18px] flex-none">
      <path d="M3.5 7.9v4.2h2.6l3.6 3V4.9l-3.6 3Z" fill="currentColor" fillOpacity={0.16} />
      <path d="M12.4 7.7a3.3 3.3 0 0 1 0 4.6" className={cn(WAVE, !on && "-translate-x-1 scale-50 opacity-0")} style={{ transformOrigin: "10px 10px" }} />
      <path d="M14.7 5.4a6.5 6.5 0 0 1 0 9.2" className={cn(WAVE, "delay-[40ms]", !on ? "-translate-x-2 scale-50 opacity-0" : volume < 0.35 && "opacity-25")} style={{ transformOrigin: "10px 10px" }} />
      <path d="m12.8 8 4 4m0-4-4 4" className={cn(WAVE, on && "scale-50 opacity-0")} style={{ transformOrigin: "14.8px 10px" }} />
    </svg>
  );
}

export interface UiSoundControlProps {
  /** The name of the switch. Default "Interface sounds". */
  label?: string;
  /** Write the state beside the icon: "Sound on" or "Sound off". Default false. */
  showState?: boolean;
  /** The two words for `showState`. */
  stateLabels?: { on: string; off: string };
  /** A volume slider beside the switch. Letting go plays a sound at the new volume. Default false. */
  showVolume?: boolean;
  volumeLabel?: string;
  className?: string;
}

/** Turns the sounds of the nearest provider on and off. Turning them on plays one, so the person hears what they chose. */
export function UiSoundControl({ label = "Interface sounds", showState = false, stateLabels = { on: "Sound on", off: "Sound off" }, showVolume = false, volumeLabel = "Volume", className }: UiSoundControlProps) {
  const { enabled, setEnabled, volume, setVolume, play } = useUiSound();
  const asked = useRef(false);
  // Once the change is in, not on the press: an app that refuses it stays silent.
  useEffect(() => {
    if (enabled && asked.current) play("on");
    asked.current = false;
  }, [enabled, play]);
  return (
    <div data-su-sound="none" className={cn("inline-flex items-center gap-2", className)}>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={label}
        onClick={() => {
          asked.current = !enabled;
          setEnabled(!enabled);
        }}
        className={cn(
          "relative inline-flex h-8 flex-none cursor-pointer items-center gap-1.5 rounded-[min(9px,calc(var(--radius,1rem)*99))] text-[13px] font-medium select-none",
          "bg-card shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.05)] transition-[background-color,color,scale] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--muted)_55%,var(--card))] active:scale-[.97] motion-reduce:transition-none dark:bg-[color-mix(in_srgb,var(--muted)_55%,var(--card))] dark:hover:bg-muted",
          "forced-colors:outline-1 forced-colors:outline-[ButtonText] forced-colors:outline-solid pointer-coarse:h-10",
          showState ? "ps-2 pe-3" : "w-8 justify-center pointer-coarse:w-10",
          enabled ? "text-foreground" : "text-muted-foreground",
          focusRing,
        )}
      >
        <Speaker on={enabled} volume={volume} />
        {showState && (
          // Both words share one cell, so the button keeps its width.
          <span aria-hidden="true" className="grid text-start">
            {[true, false].map((is) => (
              <span key={String(is)} className={cn("col-start-1 row-start-1 transition-opacity duration-(--su-dur) motion-reduce:transition-none", is !== enabled && "opacity-0")}>
                {is ? stateLabels.on : stateLabels.off}
              </span>
            ))}
          </span>
        )}
      </button>
      {showVolume && (
        <Slider
          size="sm"
          aria-label={volumeLabel}
          min={0}
          max={100}
          step={5}
          value={Math.round(volume * 100)}
          disabled={!enabled}
          formatValue={(v) => `${v}%`}
          onValueChange={(v) => setVolume(v / 100)}
          onValueCommit={() => setTimeout(() => play("tap"))}
          className="w-24"
        />
      )}
    </div>
  );
}

export default UiSoundProvider;
