"use client";
/** @registry name="action-morph" type="ui" title="Action Morph" description="A floating create button that grows as one surface into a quick-action menu, then into a short inline composer for the picked action, and folds back into the button with a drawn check once your async save lands." */

/*
 * Action Morph: one surface with three faces. The 56px button, a menu of create actions (role="menu", letter
 * shortcuts, a gliding highlight) and a composer per action (one line or multiline, optional radio choices, async
 * submit). The surface springs its width, height and corner radius to the current face: it overshoots a hair when it
 * opens up and lands exactly when it shrinks. Faces are pinned at their own size and revealed by the surface, so text
 * never reflows mid-spring. Drafts are kept per action while mounted.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { MotionStyle, isSettled, prefersReducedMotion, stepSpring, useIndicator, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion";
import { fieldClass } from "../field-class";
import { Button } from "../button";
import { Kbd } from "../kbd";
import { SegmentedControl } from "../segmented-control";

export interface ActionMorphChoices {
  /** Shown above the choices and used as the radio group's name. */
  label: string;
  options: string[];
  /** Picked when the composer first opens. Default: the first option. */
  defaultValue?: string;
}

export interface ActionMorphComposer {
  /** The composer's heading and accessible name. */
  title: string;
  placeholder?: string;
  /** A growing text area that submits with Cmd or Ctrl and Enter, instead of a one-line field that submits with Enter. */
  multiline?: boolean;
  choices?: ActionMorphChoices;
  /** Default "Add". */
  submitLabel?: string;
  /** Announced, and added to the button's name, while the check shows. Default "Saved". */
  successLabel?: string;
  /** Shown under the field when Submit is pressed with nothing written. Default "Write something first". */
  emptyHint?: string;
}

export interface ActionMorphAction {
  id: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  /** One letter that opens this composer while the menu is open. */
  shortcut?: string;
  composer: ActionMorphComposer;
}

export interface ActionMorphSubmission {
  action: string;
  /** Trimmed. */
  text: string;
  choice?: string;
}

export interface ActionMorphProps {
  actions: ActionMorphAction[];
  /** The button's accessible name and the menu's title. Default "Create". */
  label?: string;
  /** Return your save's promise: Submit spins until it settles. If it rejects, the text stays in the field and errorText shows under it. */
  onSubmit?: (submission: ActionMorphSubmission) => void | Promise<unknown>;
  /** Which lower corner holds the button; the panel opens upward and toward the opposite side. Default "end". */
  corner?: "end" | "start";
  /** How long the check stays before the plus returns, in ms. Default 1600. */
  resetAfter?: number;
  /** Shown under the field when onSubmit rejects. */
  errorText?: string;
  /** On the root, which keeps the button's 56px in the layout. Position it (fixed or absolute) yourself. */
  className?: string;
}

type Face = "button" | "menu" | "composer";
type Dim = "w" | "h" | "r";
interface Box {
  w: number;
  h: number;
  r: number;
}
interface Draft {
  text: string;
  choice?: string;
}

const FAB = 56;
const PANEL_RADIUS = 16;
const DIMS: Dim[] = ["w", "h", "r"];
const BUTTON_BOX: Box = { w: FAB, h: FAB, r: FAB / 2 };
/** Growing: damping ratio about 0.78, a little bounce (about 2% of the travel). */
const GROW: SpringConfig = { stiffness: 420, damping: 32 };
/** Folding: critically damped, it never passes its size. */
const FOLD: SpringConfig = { stiffness: 420, damping: 41 };
const depth = (f: Face) => (f === "button" ? 0 : f === "menu" ? 1 : 2);

interface Shape {
  /** Spring to `next`, or put it there at once. */
  to(next: Box, instant: boolean): void;
  stop(): void;
}

/** Springs the surface's width, height and radius, written straight to its style; one rAF loop while it moves. */
function createShape(el: HTMLElement): Shape {
  const s: Record<Dim, SpringState> = { w: { x: FAB, v: 0 }, h: { x: FAB, v: 0 }, r: { x: FAB / 2, v: 0 } };
  const t: Box = { ...BUTTON_BOX };
  const cfg: Record<Dim, SpringConfig> = { w: FOLD, h: FOLD, r: FOLD };
  let raf = 0;
  let last = 0;
  const paint = () => {
    el.style.width = `${s.w.x}px`;
    el.style.height = `${s.h.x}px`;
    el.style.borderRadius = `${Math.max(0, s.r.x)}px`;
  };
  const tick = (now: number) => {
    const dt = Math.min(64, now - last);
    last = now;
    let moving = false;
    for (const d of DIMS) {
      s[d] = stepSpring(s[d], t[d], dt, cfg[d]);
      if (isSettled(s[d], t[d], cfg[d])) s[d] = { x: t[d], v: 0 };
      else moving = true;
    }
    paint();
    raf = moving ? requestAnimationFrame(tick) : 0;
  };
  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };
  return {
    to(next: Box, instant: boolean) {
      // The whole surface grows or folds together, judged by its area, so one face change never mixes the two feels.
      const grow = next.w * next.h > s.w.x * s.h.x;
      for (const d of DIMS) {
        cfg[d] = grow ? GROW : FOLD;
        t[d] = next[d];
      }
      if (instant) {
        stop();
        for (const d of DIMS) s[d] = { x: t[d], v: 0 };
        paint();
        return;
      }
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    },
    stop,
  };
}

const noop = () => () => {};
const readMac = () => /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
/** True on Apple platforms, false on the server and first paint. */
const useMac = () => useSyncExternalStore(noop, readMac, () => false);

const svg = (d: ReactNode, size = 16) => (
  <svg viewBox="0 0 16 16" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);
const CloseIcon = svg(<path d="m4.5 4.5 7 7m0-7-7 7" />);
const BackIcon = svg(<path d="M12.5 8h-9m3.5-3.75L3.25 8 7 11.75" />);
const AlertIcon = svg(
  <>
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 5v3.25M8 10.75h.01" />
  </>,
  14,
);

const iconButton = cn(
  "grid size-7 flex-none cursor-pointer place-items-center rounded-[8px] text-muted-foreground touch-manipulation pointer-coarse:size-9",
  "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] hover:text-foreground disabled:pointer-events-none disabled:opacity-40",
  "outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
);

/* ── Faces ── */

function ButtonFace({ label, success, successLabel, turn, current, onOpen }: { label: string; success: boolean; successLabel: string; turn: number; current: boolean; onOpen: () => void }) {
  return (
    <button
      type="button"
      data-su-trigger=""
      data-su-autofocus={current ? "" : undefined}
      aria-haspopup="menu"
      aria-expanded={false}
      aria-label={success ? `${label}, ${successLabel}` : label}
      onClick={onOpen}
      className="grid size-14 cursor-pointer place-items-center rounded-full outline-none touch-manipulation select-none"
    >
      {success ? (
        <span data-su-m="draw" className="grid size-6 place-items-center">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path className="su-m-stroke" pathLength={1} d="m6.5 12.5 3.75 3.75 7.25-8" />
          </svg>
        </span>
      ) : (
        <span key={turn} className={cn("grid size-6 place-items-center", turn > 0 && "animate-[su-action-morph-turn_var(--su-dur-slow)_var(--su-ease-out)_backwards] motion-reduce:animate-none")}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5.25v13.5M5.25 12h13.5" />
          </svg>
        </span>
      )}
    </button>
  );
}

function MenuFace({
  label,
  actions,
  active,
  current,
  stagger,
  onActive,
  onPick,
  onClose,
}: {
  label: string;
  actions: ActionMorphAction[];
  active: number;
  current: boolean;
  stagger: boolean;
  onActive: (i: number) => void;
  onPick: (a: ActionMorphAction) => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const list = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const { ref: hl, place } = useIndicator<HTMLSpanElement>();
  const placed = useRef(false);

  // The highlight glides to the active row; the first placement (each time the menu opens) is instant.
  useLayoutEffect(() => {
    const el = list.current?.querySelector<HTMLElement>(`[data-su-index="${active}"]`);
    if (!el) return;
    place({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }, !placed.current);
    if (!placed.current && list.current) list.current.scrollTop = Math.max(0, el.offsetTop - list.current.clientHeight / 2 + el.offsetHeight / 2);
    placed.current = true;
  }, [active, place]);

  const keepInView = (el: HTMLElement) => {
    const l = list.current;
    if (!l) return;
    if (el.offsetTop < l.scrollTop) l.scrollTop = el.offsetTop - 2;
    else if (el.offsetTop + el.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTop = el.offsetTop + el.offsetHeight - l.clientHeight + 2;
  };
  const move = (i: number) => {
    const n = actions.length;
    if (!n) return;
    const next = (i + n) % n;
    onActive(next);
    const el = list.current?.querySelector<HTMLElement>(`[data-su-index="${next}"]`);
    if (el) {
      el.focus({ preventScroll: true });
      keepInView(el);
    }
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End") {
      e.preventDefault();
      move(e.key === "ArrowDown" ? active + 1 : e.key === "ArrowUp" ? active - 1 : e.key === "Home" ? 0 : actions.length - 1);
      return;
    }
    if (e.key.length !== 1 || e.metaKey || e.ctrlKey || e.altKey) return;
    const hit = actions.find((a) => a.shortcut?.toLowerCase() === e.key.toLowerCase());
    if (!hit) return;
    e.preventDefault();
    onPick(hit);
  };

  return (
    <div onKeyDown={onKeyDown} className="flex w-[min(16rem,calc(100vw-2rem))] flex-col p-1.5">
      <div className={cn("relative z-10 flex h-9 items-center justify-between gap-2 ps-2.5 transition-shadow duration-(--su-dur-fast)", scrolled && "shadow-[0_1px_0_var(--border)]")}>
        <span id={titleId} className="truncate text-[13px] font-medium">
          {label}
        </span>
        <button type="button" aria-label="Close" className={iconButton} onClick={onClose}>
          {CloseIcon}
        </button>
      </div>
      <div ref={list} role="menu" aria-labelledby={titleId} aria-orientation="vertical" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 0)} className="relative flex max-h-[min(20.5rem,calc(100dvh-9rem))] flex-col overflow-y-auto overscroll-contain">
        <span ref={hl} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 rounded-[10px] bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] dark:bg-[color-mix(in_srgb,var(--foreground)_9%,transparent)]" />
        {actions.map((a, i) => {
          const on = i === active;
          return (
            <button
              key={a.id}
              type="button"
              role="menuitem"
              data-su-index={i}
              data-su-active={on || undefined}
              data-su-autofocus={current && on ? "" : undefined}
              aria-keyshortcuts={a.shortcut ? a.shortcut.toLowerCase() : undefined}
              tabIndex={on ? 0 : -1}
              onClick={() => onPick(a)}
              onPointerMove={() => !on && onActive(i)}
              onFocus={() => !on && onActive(i)}
              style={stagger ? { animationDelay: `${40 + Math.min(i, 6) * 25}ms` } : undefined}
              className={cn(
                "group/item relative flex w-full flex-none cursor-pointer items-center gap-2.5 rounded-[10px] px-2 py-2 text-start touch-manipulation select-none",
                "outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                stagger && "animate-[su-action-morph-row_var(--su-dur)_var(--su-ease-out)_backwards] motion-reduce:animate-none",
              )}
            >
              {a.icon && (
                <span aria-hidden="true" className={cn("grid size-7 flex-none place-items-center transition-colors duration-(--su-dur-fast) [&_svg]:size-4", on ? "text-foreground" : "text-muted-foreground")}>
                  {a.icon}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[13.5px] leading-snug font-medium break-words">{a.label}</span>
                {a.description && <span className="mt-0.5 line-clamp-2 text-[12px] leading-snug break-words text-muted-foreground">{a.description}</span>}
              </span>
              {a.shortcut && (
                <Kbd size="sm" aria-hidden="true" className="flex-none pointer-coarse:hidden">
                  {a.shortcut.toUpperCase()}
                </Kbd>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ComposerFace({
  action,
  draft,
  state,
  invalid,
  shake,
  errorText,
  current,
  onDraft,
  onSubmit,
  onBack,
  onClose,
}: {
  action: ActionMorphAction;
  draft: Draft;
  state: "idle" | "sending" | "error";
  invalid: boolean;
  shake: number;
  errorText: string;
  current: boolean;
  onDraft: (patch: Partial<Draft>) => void;
  onSubmit: () => void;
  onBack: () => void;
  onClose: () => void;
}) {
  const id = useId();
  const mac = useMac();
  const wrap = useRef<HTMLDivElement>(null);
  const c = action.composer;
  // An empty submit shakes the field in place (no remount, so focus and the caret stay).
  useEffect(() => {
    if (!shake || prefersReducedMotion()) return;
    const a = wrap.current?.animate([{ transform: "translateX(0)" }, { transform: "translateX(-3px)", offset: 0.2 }, { transform: "translateX(2.5px)", offset: 0.45 }, { transform: "translateX(-1px)", offset: 0.7 }, { transform: "translateX(0)" }], { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    return () => a?.cancel();
  }, [shake]);
  const sending = state === "sending";
  const message = state === "error" ? errorText : invalid ? (c.emptyHint ?? "Write something first") : "";
  const describedBy = message ? `${id}-msg` : undefined;
  const choice = draft.choice ?? c.choices?.defaultValue ?? c.choices?.options[0];
  const field = {
    "data-su-autofocus": current ? "" : undefined,
    "aria-labelledby": `${id}-title`,
    "aria-invalid": message ? true : undefined,
    "aria-describedby": describedBy,
    placeholder: c.placeholder,
    value: draft.text,
    readOnly: sending,
  } as const;

  return (
    <form
      aria-labelledby={`${id}-title`}
      aria-busy={sending || undefined}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="flex w-[min(20rem,calc(100vw-2rem))] flex-col p-1.5"
    >
      <div className="flex h-9 items-center gap-1">
        <button type="button" aria-label="Back to actions" className={iconButton} onClick={onBack}>
          {BackIcon}
        </button>
        <span id={`${id}-title`} className="min-w-0 flex-1 truncate text-[13px] font-medium">
          {c.title}
        </span>
        <button type="button" aria-label="Close" className={iconButton} onClick={onClose}>
          {CloseIcon}
        </button>
      </div>
      <div className="flex flex-col gap-2.5 px-1.5 pt-1 pb-1.5">
        <div ref={wrap}>
          {c.multiline ? (
            <textarea
              {...field}
              rows={3}
              onChange={(e) => onDraft({ text: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  onSubmit();
                }
              }}
              className={cn(fieldClass, "block max-h-40 min-h-[5.25rem] resize-none px-3 py-2 leading-relaxed [field-sizing:content] pointer-coarse:text-base")}
            />
          ) : (
            <input {...field} type="text" autoComplete="off" enterKeyHint="send" onChange={(e) => onDraft({ text: e.target.value })} className={cn(fieldClass, "block h-9 px-3 pointer-coarse:h-10 pointer-coarse:text-base")} />
          )}
          {message && (
            <p id={describedBy} className="mt-1.5 flex items-start gap-1.5 px-0.5 text-[12.5px] leading-snug text-destructive animate-[su-action-morph-row_var(--su-dur)_var(--su-ease-out)_backwards] motion-reduce:animate-none [&_svg]:mt-px [&_svg]:flex-none">
              {AlertIcon}
              <span className="min-w-0 break-words">{message}</span>
            </p>
          )}
        </div>
        {c.choices && choice !== undefined && (
          <div className="flex flex-col gap-1.5">
            <span aria-hidden="true" className="px-0.5 text-[12px] text-muted-foreground">
              {c.choices.label}
            </span>
            <SegmentedControl aria-label={c.choices.label} size="sm" className="w-full" value={choice} disabled={sending} onValueChange={(v) => onDraft({ choice: v })} options={c.choices.options.map((o) => ({ value: o, label: o }))} />
          </div>
        )}
        <div className="flex items-center justify-end">
          <Button
            type="submit"
            size="sm"
            loading={sending}
            className="ms-auto"
            iconRight={
              <Kbd size="sm" tone="inverse" className="-me-1 pointer-coarse:hidden">
                {c.multiline ? (mac ? "⌘↵" : "Ctrl ↵") : "↵"}
              </Kbd>
            }
          >
            {c.submitLabel ?? "Add"}
          </Button>
        </div>
      </div>
    </form>
  );
}

/* ── Root ── */

export function ActionMorph({ actions, label = "Create", onSubmit, corner = "end", resetAfter = 1600, errorText = "Couldn't save. Your draft is kept, try again.", className }: ActionMorphProps) {
  const [face, setFace] = useState<Face>("button");
  const [actionId, setActionId] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<{ face: Face; actionId: string | null; n: number; x: number } | null>(null);
  const [active, setActive] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [run, setRun] = useState<{ id: string; state: "sending" | "error" } | null>(null);
  const [invalid, setInvalid] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [success, setSuccess] = useState<string | null>(null);
  const [turn, setTurn] = useState(0);
  const [announce, setAnnounce] = useState({ n: 0, text: "" });

  const root = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const faceEl = useRef<HTMLDivElement>(null);
  const shape = useRef<Shape | null>(null);
  const first = useRef(true);
  const seq = useRef(0);
  const token = useRef(0);
  const focusNext = useRef(false);
  const faceNow = useRef<{ face: Face; actionId: string | null }>({ face, actionId });
  const resetTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const action = actionId ? actions.find((a) => a.id === actionId) : undefined;
  const say = (text: string) => setAnnounce((a) => ({ n: a.n + 1, text }));

  const go = (next: Face, nextAction: string | null, focus: boolean) => {
    if (next === face && nextAction === actionId) return;
    // Menu and composer slide sideways (deeper comes in from the end); anything with the button only fades.
    const sideways = next !== "button" && face !== "button" && !prefersReducedMotion();
    const x = sideways ? (depth(next) > depth(face) ? 1 : -1) : 0;
    seq.current += 1;
    setLeaving({ face, actionId, n: seq.current, x });
    setFace(next);
    setActionId(nextAction);
    faceNow.current = { face: next, actionId: nextAction };
    focusNext.current = focus;
  };
  const open = () => {
    clearTimeout(resetTimer.current);
    setSuccess(null);
    setActive((i) => Math.min(i, Math.max(0, actions.length - 1)));
    go("menu", null, true);
  };
  const close = (focus: boolean) => go("button", null, focus);
  const pick = (a: ActionMorphAction) => {
    setActive(actions.indexOf(a));
    setInvalid(null);
    go("composer", a.id, true);
  };
  const back = () => {
    if (action) setActive(Math.max(0, actions.indexOf(action)));
    setInvalid(null);
    go("menu", null, true);
  };
  const setDraft = (id: string, patch: Partial<Draft>) => {
    setDrafts((d) => ({ ...d, [id]: { ...(d[id] ?? { text: "" }), ...patch } }));
    if (patch.text !== undefined) setInvalid((v) => (v === id ? null : v));
    if (patch.text !== undefined) setRun((r) => (r?.id === id && r.state === "error" ? null : r));
  };

  const submit = async () => {
    if (!action || (run?.id === action.id && run.state === "sending")) return;
    const c = action.composer;
    const d = drafts[action.id];
    const text = (d?.text ?? "").trim();
    if (!text) {
      setInvalid(action.id);
      setShake((n) => n + 1);
      say(c.emptyHint ?? "Write something first");
      faceEl.current?.querySelector<HTMLElement>("[data-su-autofocus]")?.focus({ preventScroll: true });
      return;
    }
    const id = action.id;
    const choice = c.choices ? (d?.choice ?? c.choices.defaultValue ?? c.choices.options[0]) : undefined;
    token.current += 1;
    const mine = token.current;
    setInvalid(null);
    setRun({ id, state: "sending" });
    try {
      await onSubmit?.({ action: id, text, ...(choice !== undefined ? { choice } : {}) });
    } catch {
      if (mine !== token.current) return;
      setRun({ id, state: "error" });
      say(errorText);
      if (faceNow.current.face === "composer" && faceNow.current.actionId === id) faceEl.current?.querySelector<HTMLElement>("[data-su-autofocus]")?.focus({ preventScroll: true });
      return;
    }
    if (mine !== token.current) return;
    setRun(null);
    setDrafts((all) => {
      const rest = { ...all };
      delete rest[id];
      return rest;
    });
    const successLabel = c.successLabel ?? "Saved";
    say(successLabel);
    const there = faceNow.current.face === "composer" && faceNow.current.actionId === id;
    // Fold back into the button, tinted, with the check; only from the composer that sent it.
    if (!there && faceNow.current.face !== "button") return;
    const hadFocus = !!root.current?.contains(document.activeElement);
    setSuccess(successLabel);
    if (there) go("button", null, hadFocus);
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => {
      setSuccess(null);
      setTurn((n) => n + 1);
    }, resetAfter);
  };

  // The shape follows the current face: the button's 56px circle, or the panel face's measured size.
  useLayoutEffect(() => {
    const s = surface.current;
    const f = faceEl.current;
    if (!s || !f) return;
    shape.current ??= createShape(s);
    const sh = shape.current;
    const read = (instant: boolean) => sh.to(face === "button" ? BUTTON_BOX : { w: f.offsetWidth, h: f.offsetHeight, r: PANEL_RADIUS }, instant || prefersReducedMotion());
    read(first.current);
    first.current = false;
    if (face === "button" || typeof ResizeObserver === "undefined") return;
    let size = `${f.offsetWidth}x${f.offsetHeight}`;
    const ro = new ResizeObserver(() => {
      const now = `${f.offsetWidth}x${f.offsetHeight}`;
      if (now === size) return;
      size = now;
      read(false);
    });
    ro.observe(f);
    return () => ro.disconnect();
  }, [face, actionId]);

  // Focus moves into each new face: the active action, the composer's field, or the button on close.
  useLayoutEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    faceEl.current?.querySelector<HTMLElement>("[data-su-autofocus]")?.focus({ preventScroll: true });
  }, [face, actionId]);

  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => setLeaving((l) => (l?.n === leaving.n ? null : l)), 260);
    return () => clearTimeout(t);
  }, [leaving]);

  // A press outside closes it and keeps the drafts; focus stays where the press put it.
  useEffect(() => {
    if (face === "button") return;
    const down = (e: PointerEvent) => {
      if (root.current?.contains(e.target as Node)) return;
      go("button", null, false);
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  });

  useEffect(
    () => () => {
      shape.current?.stop();
      clearTimeout(resetTimer.current);
      token.current += 1;
    },
    [],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Escape" || face === "button") return;
    e.preventDefault();
    e.stopPropagation();
    if (face === "composer") back();
    else close(true);
  };
  // Tabbing out of the open surface closes it, without pulling focus back.
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    const to = e.relatedTarget as Node | null;
    if (face !== "button" && to && !root.current?.contains(to)) close(false);
  };

  const renderFace = (f: Face, aId: string | null, current: boolean) => {
    if (f === "button") return <ButtonFace label={label} success={!!success && current} successLabel={success ?? ""} turn={current ? turn : 0} current={current} onOpen={open} />;
    if (f === "menu") return <MenuFace label={label} actions={actions} active={active} current={current} stagger={current && leaving?.face === "button"} onActive={setActive} onPick={pick} onClose={() => close(true)} />;
    const a = aId ? actions.find((x) => x.id === aId) : undefined;
    if (!a) return null;
    return (
      <ComposerFace
        action={a}
        draft={drafts[a.id] ?? { text: "" }}
        state={run?.id === a.id ? run.state : "idle"}
        invalid={invalid === a.id}
        shake={current && invalid === a.id ? shake : 0}
        errorText={errorText}
        current={current}
        onDraft={(p) => setDraft(a.id, p)}
        onSubmit={() => void submit()}
        onBack={back}
        onClose={() => close(true)}
      />
    );
  };

  const anchor = cn("absolute bottom-0", corner === "start" ? "start-0" : "end-0");
  const panel = face !== "button";
  const tinted = !panel && !!success;
  const entering = leaving && leaving.face !== face;

  return (
    <div ref={root} onKeyDown={onKeyDown} onBlur={onBlur} data-su-face={face} data-su-corner={corner} className={cn("relative inline-block size-14 flex-none align-bottom", className)}>
      <MotionStyle />
      <div
        ref={surface}
        style={{ width: FAB, height: FAB, borderRadius: FAB / 2 }}
        className={cn(
          anchor,
          "z-30 overflow-clip",
          "transition-[background-color,color,box-shadow,scale] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-[background-color,color,box-shadow]",
          panel
            ? "bg-card text-foreground shadow-[0_0_0_1px_var(--border),0_16px_36px_-14px_rgb(0_0_0/0.3),0_2px_6px_-2px_rgb(0_0_0/0.08)] dark:bg-[color-mix(in_srgb,var(--muted)_55%,var(--card))] dark:shadow-[0_0_0_1px_var(--border),0_16px_40px_-14px_rgb(0_0_0/0.75)]"
            : tinted
              ? cn(STATE_TEXT.finished, "bg-current shadow-[0_10px_24px_-10px_color-mix(in_srgb,currentColor_60%,transparent),0_2px_4px_-2px_rgb(0_0_0/0.2)] *:text-background")
              : "bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))] shadow-[0_10px_24px_-10px_rgb(0_0_0/0.45),0_2px_4px_-2px_rgb(0_0_0/0.2)] hover:bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_88%,var(--background))]",
          "has-[[data-su-trigger]:active]:scale-[.94] motion-reduce:has-[[data-su-trigger]:active]:scale-100",
          "has-[[data-su-trigger]:focus-visible]:outline-solid has-[[data-su-trigger]:focus-visible]:outline-2 has-[[data-su-trigger]:focus-visible]:outline-offset-2 has-[[data-su-trigger]:focus-visible]:outline-ring",
        )}
      >
        {entering && (
          <div
            key={`leave-${leaving.n}`}
            inert
            aria-hidden="true"
            style={{ "--su-am-x": `${-leaving.x * 24}px` } as CSSProperties}
            className={cn(anchor, "pointer-events-none animate-[su-action-morph-out_var(--su-dur-fast)_var(--su-ease-out)_both] rtl:[--su-am-flip:-1]")}
          >
            {renderFace(leaving.face, leaving.actionId, false)}
          </div>
        )}
        <div
          key={`${face}-${actionId ?? ""}`}
          ref={faceEl}
          style={entering ? ({ "--su-am-x": `${leaving.x * 24}px`, animationDelay: leaving.face === "button" || face === "button" ? "60ms" : "30ms" } as CSSProperties) : undefined}
          className={cn(anchor, entering && "animate-[su-action-morph-in_var(--su-dur)_var(--su-ease-out)_backwards] rtl:[--su-am-flip:-1]")}
        >
          {renderFace(face, actionId, true)}
        </div>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {announce.text && <span key={announce.n}>{announce.text}</span>}
      </span>
    </div>
  );
}

export default ActionMorph;
