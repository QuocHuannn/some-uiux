"use client";
/** @registry name="secret-field" type="ui" title="Secret field" description="A read-only API key or token, masked to its prefix and last 4 characters. Reveal by press and hold or a toggle, copy without revealing, and the mask comes back on its own after a timeout, a copy, a blur or a hidden tab." */

/**
 * SecretField: shows a key the person already has (an API key, a signing secret, a token) without putting it on the
 * screen. Masked, it shows the type prefix and the last 4 characters ("su_live_••••••••38f2") and the secret is not in
 * the DOM. The key opens between its two ends: the prefix stays, the last 4 slide out and the hidden middle opens in the
 * gap; hidden again, every letter is a dot at once and the last 4 slide back over them. Reveal is a press and hold (it hides again on release) or a toggle (it hides again after `revealTimeout`,
 * 10 seconds by default, with a hairline that drains with the clock). Copy writes the whole value without showing it.
 * The mask also comes back after a copy, when focus leaves the field, and when the tab is hidden or the window loses
 * focus. `onReveal` is called each time the value is shown, for an audit log. `actions` takes a Rotate button or a menu.
 */
// The opening between the two ends is adapted from knowns-dev/knowns-ui (MIT, Copyright (c) 2026 Knowns Lab)
// registry/knowns/ui/knowns/secret-field/secret-field.tsx at d30e80d.
import { useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import { EASE, MOTION, MotionStyle, prefersReducedMotion, useChangeCount, usePlay } from "@/lib/some-uiux/motion";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { SURFACE } from "../field-class";
import { MASK_DOTS, isRevealKey, maskedLabel, openParts, revealTimeoutFor, splitSecret, type MaskCause, type RevealCause, type RevealMode, type SecretParts } from "./secret-field-utils";

export type { MaskCause, RevealCause, RevealMode, SecretParts } from "./secret-field-utils";

export type SecretFieldSize = "sm" | "md" | "lg";

export interface SecretFieldProps {
  /** The secret. It is only rendered while revealed. Leave it out and pass `parts` and `load` to fetch it on demand. */
  value?: string;
  /**
   * What the mask shows, e.g. { head: "su_live_", tail: "38f2" } from your stored prefix and last 4. Needed without
   * `value`; with `value` it replaces the parts worked out from the secret.
   */
  parts?: Pick<SecretParts, "head" | "tail">;
  /**
   * Without `value`: fetch the secret when the person reveals or copies it. A hold shows it when it arrives (dropped if
   * they let go first), Copy writes it and keeps nothing, and the mask clears it. Resolve null when the key cannot be
   * shown again. `signal` aborts when the reveal ends first or the field unmounts.
   */
  load?: (signal: AbortSignal) => Promise<string | null>;
  /** Said in the field for a moment, and spoken, when load resolves null. "" says nothing. Default "This key can't be shown again." */
  unavailableLabel?: string;
  /** The field's name for screen readers, e.g. "Production key". Or point `aria-labelledby` at your own label. */
  label?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  /** "hold": shown while the eye is pressed. "toggle": the eye shows and hides it, and it hides again after revealTimeout. */
  revealMode?: RevealMode;
  /** Toggle mode: ms before the mask comes back. 0 or null keeps it shown until hidden by hand. Default 10000. */
  revealTimeout?: number | null;
  /** Whether the value is shown; leave unset to let the field manage it. */
  revealed?: boolean;
  /** Called when the value is shown or hidden, with why. */
  onRevealedChange?: (revealed: boolean, cause: RevealCause | MaskCause) => void;
  /** Called each time the value is shown, e.g. to write an audit entry. */
  onReveal?: (cause: RevealCause) => void;
  /** Called after the value is on the clipboard. */
  onCopy?: () => void;
  /** Kept in view while masked: "auto" (a type prefix like su_live_), a number of characters, or a literal prefix. */
  prefix?: "auto" | number | string;
  /** Characters kept in view at the end. Default 4. */
  visibleEnd?: number;
  /** Show the Copy button. Default true. */
  copyable?: boolean;
  /** Shown beside the key, where there is room, and spoken after a copy. Default "Copied". */
  copiedLabel?: string;
  /** Extra controls at the end of the field, e.g. a Rotate button. */
  actions?: ReactNode;
  size?: SecretFieldSize;
  disabled?: boolean;
  id?: string;
  className?: string;
}

// 28 / 32 / 36px, taller on touch screens; the same as Input so they line up in a form.
const SIZE: Record<SecretFieldSize, { frame: string; btn: string }> = {
  sm: { frame: "h-7 gap-1 rounded-[8px] pl-2.5 pr-1 text-[12px] pointer-coarse:h-9", btn: "size-5 rounded-[5px] [&_svg]:size-3.5 pointer-coarse:size-7" },
  md: { frame: "h-8 gap-1 rounded-[9px] pl-3 pr-1 text-[12.5px] pointer-coarse:h-10", btn: "size-6 rounded-[7px] [&_svg]:size-4 pointer-coarse:size-8" },
  lg: { frame: "h-9 gap-1 rounded-[10px] pl-3.5 pr-1.5 text-[13px] pointer-coarse:h-11", btn: "size-7 rounded-[8px] [&_svg]:size-4 pointer-coarse:size-9" },
};

// The dots of the mask are drawn one character wide, so a letter and the dot that hides it share a seat in any mono
// font. While a key loads the dots breathe. The Copied note comes and goes on one clock, and the timeout hairline is
// linear, as long as the timeout. All are catch-all `su-` names, so reduced motion stops them.
const CSS = `
.su-sf-dots { background: radial-gradient(circle, currentColor 0.125em, transparent 0.16em) 0 50% / 1ch 1ch round no-repeat; -webkit-text-fill-color: transparent; }
@keyframes su-sf-wait { from { opacity: 1; } to { opacity: 0.35; } }
.su-sf-wait .su-sf-dots { animation: su-sf-wait 700ms var(--su-ease-inout, cubic-bezier(0.65, 0, 0.35, 1)) var(--su-dur, 180ms) infinite alternate; }
@keyframes su-sf-ink { from { color: var(--muted-foreground); } }
.su-sf-ink { animation: su-sf-ink var(--su-dur-glide, 410ms) linear both; }
@keyframes su-sf-note { 0% { opacity: 0; transform: translateX(-4px); } 10%, 90% { opacity: 1; transform: none; } 100% { opacity: 0; transform: none; } }
.su-sf-note { animation: su-sf-note linear both; }
@keyframes su-sf-drain { from { transform: scaleX(1); } to { transform: scaleX(0); } }
.su-sf-drain { animation-name: su-sf-drain; animation-timing-function: linear; animation-fill-mode: both; }
.su-sf-scroll { mask-image: linear-gradient(to right, transparent, #000 var(--su-fade-l), #000 calc(100% - var(--su-fade-r)), transparent); }
@supports (animation-timeline: scroll()) { .su-sf-scroll { animation: su-sf-fade linear both; animation-timeline: scroll(self inline); } }
@keyframes su-sf-fade { 0% { --su-fade-l: 0px; --su-fade-r: 16px; } 8%, 92% { --su-fade-l: 16px; --su-fade-r: 16px; } 100% { --su-fade-l: 16px; --su-fade-r: 0px; } }
@media (prefers-reduced-motion: reduce) { .su-sf-wait .su-sf-dots, .su-sf-ink, .su-sf-note, .su-sf-drain { animation: none; } .su-sf-drain { opacity: 0; } }
`;

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
/**
 * The eye shows the action, not the state: open while masked (the action is reveal), slashed while revealed (the action
 * is hide). The slash draws in or out and the pupil shrinks under it (away, its dash sits past the start of the line, or a
 * round cap would stay as a dot). Stroke offset and transform only, --su-dur ease-out.
 */
const Eye = ({ off }: { off: boolean }) => (
  <svg {...svg}>
    <path d="M1.75 8S4 3.75 8 3.75 14.25 8 14.25 8 12 12.25 8 12.25 1.75 8 1.75 8z" />
    <circle cx="8" cy="8" r="2" style={{ transformOrigin: "8px 8px" }} className={cn("transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", off && "scale-[0.6]")} />
    <path d="M2.5 2.5l11 11" pathLength={1} strokeDasharray="1 2" style={{ strokeDashoffset: off ? 0 : 1.2 }} className="transition-[stroke-dashoffset] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" />
  </svg>
);
const CopyIcon = () => (
  <svg {...svg}>
    <rect x="5.25" y="5.25" width="8" height="8" rx="1.75" />
    <path d="M10.75 5.25V4A1.75 1.75 0 0 0 9 2.25H4A1.75 1.75 0 0 0 2.25 4v5A1.75 1.75 0 0 0 4 10.75h1.25" />
  </svg>
);
const CheckIcon = () => (
  <svg {...svg}>
    <path className="su-m-stroke" pathLength={1} d="m3.5 8.5 3 3 6-7" />
  </svg>
);

/**
 * Writes a key that is still being fetched. The write starts with the press and the text follows, because Safari turns
 * down a write that starts after a request.
 */
async function writeFetched(text: Promise<string>): Promise<void> {
  if (typeof ClipboardItem === "function" && navigator.clipboard?.write) {
    const blob = text.then((t) => new Blob([t], { type: "text/plain" }));
    // Said below, once.
    blob.catch(() => {});
    try {
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
      return;
    } catch {
      /* no key, not allowed, or no promises in a ClipboardItem: the plain way says which */
    }
  }
  await writeClipboard(await text);
}

const COPIED_MS = 1600;
/** How long a message (a key that cannot be shown, a blocked copy) stands in the field. */
const PROBLEM_MS = 4000;

/* ── The opening ── */

const part = (root: Element | null, name: string) => root?.querySelector<HTMLElement>(`[data-part="${name}"]`) ?? null;
const box = (el: Element | null) => el?.getBoundingClientRect() ?? null;
/** Where the letters `from` to `to` of a plain text stand. */
const letterBox = (text: Node, from: number, to: number) => {
  if (from >= to) return null;
  const r = document.createRange();
  r.setStart(text, from);
  r.setEnd(text, to);
  return r.getBoundingClientRect?.() ?? null;
};
/** The dots that stand in for letters on the move are clipped away at rest. */
const SHUT = "inset(0 100% 0 0)";

/** Where the open key stood on screen when it was hidden, so the mask closes from there. */
interface OpenAt {
  head: number | null;
  tail: number | null;
  /** The right edge of the letters, inside the field. */
  right: number;
  /** The left edge of the letters, off the field when a long key is scrolled. */
  left: number;
}

/** Puts the moving dots over `left` to `right` (screen x) and runs their cut edges from one pair of x to another. */
const cover = (el: HTMLElement | null, frame: DOMRect, left: number, right: number, from: [number, number], to: [number, number]) => {
  if (!el || right <= left) return null;
  el.style.left = `${left - frame.left}px`;
  el.style.width = `${right - left}px`;
  const cut = ([a, b]: [number, number]) => ({ clipPath: `inset(0 ${right - b}px 0 ${a - left}px)` });
  return glide(el, cut(from), cut(to));
};

/** Runs one element from `from` to its rest on the glide spring. */
const glide = (el: Element | null, from: Keyframe, to: Keyframe) => {
  if (!el || typeof el.animate !== "function") return null;
  const a = el.animate([from, to], { duration: MOTION.glide, easing: EASE.glide });
  a.finished?.catch(() => {});
  return a;
};
/** From where it was drawn to where it is. */
const slide = (el: Element | null, from: number | null | undefined, to: number | null | undefined) =>
  from == null || to == null || Math.abs(from - to) < 0.5 ? null : glide(el, { transform: `translateX(${from - to}px)` }, { transform: "none" });

/**
 * The secret on screen. It opens from the seam in the mask, the point where the dots meet the last characters: the
 * tail glides from there to its real place and the letters are uncovered on both sides of the seam. It is three pieces
 * only while it opens, and one run of text from then on, so it reads, selects and copies as one key. It mounts to show
 * and unmounts to hide, so the secret leaves the DOM on the same frame; on the way out it notes where it stood.
 */
function OpenKey({ secret, parts, move, value, mask, dots, closing, textRef }: { secret: string; parts: SecretParts; /** False when the field starts out open. */ move: boolean; value: RefObject<HTMLElement | null>; mask: RefObject<HTMLElement | null>; dots: RefObject<HTMLElement | null>; closing: RefObject<OpenAt | null>; textRef: RefObject<HTMLSpanElement | null> }) {
  const [opening, setOpening] = useState(() => move && !prefersReducedMotion() && typeof Element.prototype.animate === "function");
  // Before the paint: a long key scrolls inside the field and starts at its end, so the characters people check show.
  useLayoutEffect(() => {
    if (textRef.current) textRef.current.scrollLeft = textRef.current.scrollWidth;
  }, [secret, textRef]);
  const cut = useRef(parts);
  useLayoutEffect(() => {
    cut.current = parts;
  });

  useLayoutEffect(() => {
    const el = textRef.current;
    const frame = value.current;
    if (!el || !frame) return;
    const runs: (Animation | null)[] = [];
    const hid = box(part(mask.current, "dots"));
    const letters = box(part(el, "hidden"));
    if (hid && letters) {
      // The mask may still be closing: its tail is measured where it is drawn, so a quick second press turns it round.
      const seam = box(part(mask.current, "tail"))?.left ?? hid.right;
      const tail = part(el, "tail");
      const f = box(frame)!;
      runs.push(slide(part(el, "head"), box(part(mask.current, "head"))?.left, box(part(el, "head"))?.left));
      runs.push(slide(tail, seam, box(tail)?.left));
      runs.push(glide(part(el, "hidden"), { clipPath: `inset(0 ${letters.right - seam}px 0 ${seam - letters.left}px)` }, { clipPath: "inset(0 0px 0 0px)" }));
      runs.push(cover(dots.current, f, Math.max(letters.left, f.left), seam, [hid.left, seam], [letters.left, letters.left]));
    }
    Promise.all(runs.map((a) => a?.finished)).then(
      // A selection made on the way stays.
      () => el.isConnected && !document.getSelection()?.containsNode(el, true) && setOpening(false),
      () => {},
    );
    return () => {
      const f = box(frame)!;
      const { head, hidden, tail } = cut.current;
      const text = el.firstChild?.nodeType === Node.TEXT_NODE ? el.firstChild : null;
      const at = (name: "head" | "hidden" | "tail", from: number, to: number) => (text ? letterBox(text, from, to) : box(part(el, name)));
      const h = at("head", 0, head.length);
      const l = at("hidden", head.length, head.length + hidden.length);
      const t = at("tail", head.length + hidden.length, head.length + hidden.length + tail.length);
      const right = t?.left ?? l?.right ?? f.left;
      closing.current = { head: h?.left ?? null, tail: t?.left ?? null, right: Math.min(right, f.right), left: l?.left ?? f.left };
      runs.forEach((a) => a?.cancel());
    };
    // Only the first showing opens; a new secret while shown just replaces the text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <span ref={textRef} tabIndex={-1} className="su-sf-scroll block overflow-x-auto whitespace-nowrap outline-none select-all [grid-area:1/1] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {opening ? (
        <>
          {parts.head && (
            <span data-part="head" className="su-sf-ink inline-block">
              {parts.head}
            </span>
          )}
          <span data-part="hidden" className="inline-block">
            {parts.hidden}
          </span>
          {parts.tail && (
            <span data-part="tail" className="inline-block">
              {parts.tail}
            </span>
          )}
        </>
      ) : (
        secret
      )}
    </span>
  );
}

export interface MaskedSecretProps {
  /** The kept parts: the type prefix and the last characters. Build them with splitSecret, or from a stored prefix and last 4. */
  parts: Pick<SecretParts, "head" | "tail">;
  className?: string;
}

/**
 * The mask on its own, the same glyphs SecretField draws: the prefix, a fixed run of dots and the last characters, in
 * mono at the size of the text around it, and a spoken label that never holds the secret. Use it where a key is listed
 * but never revealed, so the list and the field look like one family. In a narrow box the dots give way first, down to
 * three, then the prefix; the last characters always show.
 */
export function MaskedSecret({ parts, className }: MaskedSecretProps) {
  return (
    <span data-slot="masked-secret" className={cn("flex min-w-0 font-mono tabular-nums", className)}>
      <style href="su-secret-field" precedence="default">
        {CSS}
      </style>
      {/* A key reads from left to right on every page. */}
      <span aria-hidden="true" dir="ltr" className="flex min-w-0 whitespace-nowrap select-none">
        {parts.head && <span data-part="head" className="min-w-0 truncate text-muted-foreground">{parts.head}</span>}
        <span data-part="dots" className="su-sf-dots min-w-[3ch] shrink-[99999] overflow-hidden text-muted-foreground/75">{"•".repeat(MASK_DOTS)}</span>
        {parts.tail && <span data-part="tail" className="flex-none text-foreground">{parts.tail}</span>}
      </span>
      <span className="sr-only">{maskedLabel({ head: parts.head, hidden: "", tail: parts.tail })}</span>
    </span>
  );
}

export function SecretField({
  value,
  parts: partsProp,
  load,
  unavailableLabel = "This key can't be shown again.",
  label,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  revealMode = "hold",
  revealTimeout,
  revealed,
  onRevealedChange,
  onReveal,
  onCopy,
  prefix = "auto",
  visibleEnd,
  copyable = true,
  copiedLabel = "Copied",
  actions,
  size = "md",
  disabled,
  id,
  className,
}: SecretFieldProps) {
  const [ownShown, setOwnShown] = useState(false);
  const [copied, setCopied] = useState(false);
  // Counts copies, so a second one within the note's time plays it again.
  const [copies, setCopies] = useState(0);
  const [status, setStatus] = useState("");
  // What went wrong, said in the field where the key would be. Never while the key is showing.
  const [problem, setProblem] = useState("");
  // A secret fetched by `load`, kept only while it is shown.
  const [loaded, setLoaded] = useState<string | null>(null);
  // A controlled hide forgets a loaded secret too, so the next reveal loads it again.
  if (revealed === false && loaded !== null) setLoaded(null);
  const secret = value ?? loaded;
  // Shown only with a secret to show: a controlled reveal waits for `load`.
  const shown = !disabled && (revealed ?? ownShown) && secret != null;
  const textRef = useRef<HTMLSpanElement>(null);
  // A pointer or key hold in progress, so the click that follows it is not read as a screen reader's click.
  const holding = useRef(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const valueId = useId();
  const turn = useChangeCount(shown);
  const valueRef = useRef<HTMLSpanElement>(null);
  const maskRef = useRef<HTMLSpanElement>(null);
  const dotsRef = useRef<HTMLSpanElement>(null);
  const openAt = useRef<OpenAt | null>(null);
  const closingRuns = useRef<(Animation | null)[]>([]);
  const problemTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const play = usePlay(copied, (_, next) => (next ? "draw" : undefined));
  const s = SIZE[size];
  const [busy, setBusy] = useState(false);
  const loadCtl = useRef<AbortController | null>(null);
  const parts = partsProp ? { head: partsProp.head ?? "", tail: partsProp.tail ?? "" } : value !== undefined ? splitSecret(value, { prefix, end: visibleEnd }) : { head: "", tail: "" };
  // A screen reader's click in hold mode (no pointer, no key hold) reveals like a toggle, so it gets the timeout.
  const [virtual, setVirtual] = useState(false);
  const timeout = revealTimeoutFor(virtual ? "toggle" : revealMode, revealTimeout);

  const set = (next: boolean, cause: RevealCause | MaskCause) => {
    // Hiding also drops a load in flight and forgets a loaded secret.
    if (!next) {
      loadCtl.current?.abort();
      if (value === undefined) setLoaded(null);
    }
    if (next === shown) return;
    if (!next) setVirtual(false);
    if (revealed === undefined) setOwnShown(next);
    onRevealedChange?.(next, cause);
    if (next) onReveal?.(cause as RevealCause);
  };
  // The timers and listeners below call the newest `set`, without re-arming on every render.
  const latest = useRef(set);
  useEffect(() => {
    latest.current = set;
  });

  useEffect(
    () => () => {
      clearTimeout(copyTimer.current);
      clearTimeout(problemTimer.current);
      loadCtl.current?.abort();
    },
    [],
  );

  /** Says what went wrong, in the field and to a screen reader, then gives the mask back. "" clears it. */
  const say = (message: string, inField = true) => {
    clearTimeout(problemTimer.current);
    setStatus(message);
    setProblem(inField ? message : "");
    if (message) problemTimer.current = setTimeout(() => (setProblem(""), setStatus("")), PROBLEM_MS);
  };

  /** The secret: `value`, or one fetched by `load`. Undefined when there is none, the load failed or it was cut short. */
  const fetchSecret = async (): Promise<string | undefined> => {
    if (problem) say("");
    if (secret != null) return secret;
    if (!load) return undefined;
    loadCtl.current?.abort();
    const ctl = new AbortController();
    loadCtl.current = ctl;
    setBusy(true);
    try {
      const v = await load(ctl.signal);
      if (ctl.signal.aborted) return undefined;
      if (v == null) say(unavailableLabel);
      return v ?? undefined;
    } catch {
      if (!ctl.signal.aborted) say("Could not load the key. Try again.");
      return undefined;
    } finally {
      if (loadCtl.current === ctl) {
        loadCtl.current = null;
        setBusy(false);
      }
    }
  };

  /** Show the secret, loading it first when needed. A hold let go while it loads shows nothing. */
  const reveal = async (cause: RevealCause) => {
    if (problem) say("");
    if (secret != null) return set(true, cause);
    const v = await fetchSecret();
    if (v === undefined) return;
    setLoaded(v);
    latest.current(true, cause);
  };

  // Toggle mode: the mask comes back after the timeout. The hairline drains with the same clock.
  useEffect(() => {
    if (!shown || timeout === null) return;
    const t = setTimeout(() => latest.current(false, "timeout"), timeout);
    return () => clearTimeout(t);
  }, [shown, timeout]);

  // Hidden: the letters are already gone, dots stand in their seats, and the tail glides back over them to the mask.
  useLayoutEffect(() => {
    const was = openAt.current;
    openAt.current = null;
    // Shown again halfway: OpenKey's effect ran first and measured the mask where it was drawn. Only now may it stop.
    closingRuns.current.forEach((a) => a?.cancel());
    closingRuns.current = [];
    const frame = box(valueRef.current);
    if (shown || !was || !frame || prefersReducedMotion()) return;
    const mask = maskRef.current;
    const rest = part(mask, "dots");
    const to = box(rest);
    if (!to) return;
    closingRuns.current = [
      slide(part(mask, "head"), was.head, box(part(mask, "head"))?.left),
      slide(part(mask, "tail"), was.tail, box(part(mask, "tail"))?.left),
      cover(dotsRef.current, frame, Math.max(frame.left, Math.min(was.left, to.left)), Math.max(was.right, to.right), [was.left, was.right], [to.left, to.right]),
      // The moving dots stand in for the mask's own until they land on them.
      glide(rest, { opacity: 0 }, { opacity: 0 }),
    ];
  }, [shown]);

  // A hidden tab or a window that loses focus puts the mask back.
  useEffect(() => {
    if (!shown) return;
    const hide = () => latest.current(false, "hidden");
    const vis = () => document.visibilityState === "hidden" && hide();
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("blur", hide);
    return () => {
      document.removeEventListener("visibilitychange", vis);
      window.removeEventListener("blur", hide);
    };
  }, [shown]);

  const startHold = () => {
    holding.current = true;
    void reveal("hold");
  };
  const endHold = () => {
    if (!holding.current) return;
    set(false, "release");
  };

  const onEyeClick = () => {
    if (revealMode === "toggle") return shown ? set(false, "toggle") : void reveal("toggle");
    if (holding.current) return void (holding.current = false);
    // No pointer and no key hold came first: a screen reader or switch access activated the button.
    if (shown) return set(false, "toggle");
    setVirtual(true);
    void reveal("toggle");
  };
  const onEyePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (revealMode !== "hold" || e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    startHold();
  };
  const onEyeKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (revealMode !== "hold" || (e.key !== " " && e.key !== "Enter")) return;
    e.preventDefault(); // no click, and no click per key repeat
    if (isRevealKey(e)) startHold();
  };
  const onEyeKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (revealMode !== "hold" || (e.key !== " " && e.key !== "Enter")) return;
    e.preventDefault();
    endHold();
    holding.current = false;
  };

  const copy = async () => {
    if (problem) say("");
    // A secret still to be fetched goes to the clipboard as a promise, so Safari counts the write as part of the press.
    let missing = false;
    const fetched = async () => {
      const v = await fetchSecret();
      if (v !== undefined) return v;
      missing = true;
      throw new Error("no secret");
    };
    try {
      await (secret != null ? writeClipboard(secret) : writeFetched(fetched()));
    } catch {
      if (missing) return;
      if (shown && textRef.current) {
        // Revealed: select it, so Cmd or Ctrl+C works.
        const range = document.createRange();
        range.selectNodeContents(textRef.current);
        window.getSelection()?.removeAllRanges();
        window.getSelection()?.addRange(range);
      }
      say(shown ? "Copy was blocked. The key is selected, press Ctrl or Command and C." : "Copy was blocked. Reveal the key and copy it by hand.", !shown);
      return;
    }
    onCopy?.();
    set(false, "copy");
    setCopied(true);
    setCopies((n) => n + 1);
    clearTimeout(problemTimer.current);
    setProblem("");
    setStatus(copiedLabel);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => (setCopied(false), setStatus("")), COPIED_MS);
  };

  // Safari gives a pressed button no focus: with the focus on the key, a press on the eye blurs it to nowhere. That press
  // is still in the field, and hiding for it would make the click that follows show the key again.
  const pressed = useRef(false);
  const onPress = () => {
    pressed.current = true;
    setTimeout(() => (pressed.current = false));
  };
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    const to = e.relatedTarget as Node | null;
    if (to ? e.currentTarget.contains(to) : pressed.current) return;
    // Pointer holds keep the button focused; anything else moving focus out hides it.
    holding.current = false;
    set(false, "blur");
  };

  const btn = cn(
    "grid flex-none cursor-pointer place-items-center text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50",
    s.btn,
    focusRing,
  );
  // The name says what a press does now, in line with the icon.
  const eyeLabel = shown ? (revealMode === "hold" && !virtual ? "Release to hide" : "Hide") : revealMode === "hold" ? "Hold to reveal" : "Reveal";

  return (
    <div
      role="group"
      id={id}
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-disabled={disabled || undefined}
      aria-busy={busy || undefined}
      data-slot="secret-field"
      data-revealed={shown || undefined}
      onPointerDownCapture={onPress}
      onBlur={onBlur}
      className={cn("relative flex w-full min-w-0 items-center overflow-hidden", SURFACE, s.frame, disabled && "opacity-50", className)}
    >
      <MotionStyle />
      <span ref={valueRef} id={valueId} dir="ltr" className="relative grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] font-mono tabular-nums">
        {/* One line high and it wraps: where the key leaves no room for the note, the note falls to a second line that is cut off. */}
        <span ref={maskRef} className={cn("flex h-[1lh] min-w-0 flex-wrap items-baseline justify-between gap-x-3 overflow-hidden [grid-area:1/1]", (shown || problem) && "invisible", busy && "su-sf-wait")}>
          <MaskedSecret parts={parts} className="max-w-full" />
          {copied && (
            <span key={copies} aria-hidden="true" data-slot="secret-field-note" style={{ animationDuration: `${COPIED_MS}ms` }} className="su-sf-note pr-1 font-sans whitespace-nowrap">
              {copiedLabel}
            </span>
          )}
        </span>
        {shown && <OpenKey secret={secret} parts={openParts(secret, parts)} move={turn > 0} value={valueRef} mask={maskRef} dots={dotsRef} closing={openAt} textRef={textRef} />}
        <span ref={dotsRef} aria-hidden="true" style={{ clipPath: SHUT }} className="su-sf-dots pointer-events-none absolute inset-y-0 left-0 w-0 text-muted-foreground/75" />
        {problem && !shown && (
          <span aria-hidden="true" dir="auto" data-slot="secret-field-problem" data-su-m="arrive" className="truncate font-sans [grid-area:1/1]">
            {problem}
          </span>
        )}
      </span>
      <button
        type="button"
        aria-label={eyeLabel}
        data-slot="secret-field-eye"
        aria-controls={valueId}
        title={eyeLabel}
        disabled={disabled}
        onClick={onEyeClick}
        onPointerDown={onEyePointerDown}
        onPointerUp={endHold}
        onPointerCancel={() => (endHold(), (holding.current = false))}
        onLostPointerCapture={endHold}
        onKeyDown={onEyeKeyDown}
        onKeyUp={onEyeKeyUp}
        onContextMenu={revealMode === "hold" ? (e) => e.preventDefault() : undefined}
        className={cn(btn, "touch-none select-none", (shown || busy) && "bg-muted text-foreground", busy && "cursor-progress")}
      >
        <Eye off={shown} />
      </button>
      {copyable && (
        <button type="button" aria-label={copied ? copiedLabel : "Copy"} title="Copy" disabled={disabled} onClick={() => void copy()} className={btn}>
          <span key={String(copied)} data-su-m={play} className="grid place-items-center">
            {copied ? <CheckIcon /> : <CopyIcon />}
          </span>
        </button>
      )}
      {actions && <span className="flex flex-none items-center gap-1">{actions}</span>}
      {shown && timeout !== null && <span aria-hidden="true" data-slot="secret-field-drain" style={{ animationDuration: `${timeout}ms` }} className="su-sf-drain pointer-events-none absolute inset-x-2 bottom-0 h-px origin-left bg-foreground/35" />}
      <span role="status" aria-live="polite" className="sr-only">
        {status}
      </span>
    </div>
  );
}
