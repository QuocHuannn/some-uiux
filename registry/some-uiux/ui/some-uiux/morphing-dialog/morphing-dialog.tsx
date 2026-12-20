"use client";
/** @registry name="morphing-dialog" type="ui" title="Morphing Dialog" description="A card that grows into a modal dialog and shrinks back into place: the card's frame, image, title and subtitle travel to their places in the dialog with the View Transitions API, with a transform-and-fade fallback. A native modal dialog, so focus is trapped, Escape and a backdrop click close it, the page behind is inert and focus returns to the card. On touch, pull it down to close. Instant with reduced motion." */

// Adapted from ibelick/motion-primitives (MIT, © 2024 ibelick) components/core/morphing-dialog.tsx @120f64f.
// The upstream animates shared layout with the motion library; this rewrite uses View Transitions and WAAPI.

/**
 * MorphingDialog: a trigger (usually a card) that grows into a dialog, and a dialog that shrinks back into it.
 *
 *   <MorphingDialog>
 *     <MorphingDialogTrigger>  <MorphingDialogImage/> <MorphingDialogTitle/> <MorphingDialogSubtitle/>  </MorphingDialogTrigger>
 *     <MorphingDialogContent>  <MorphingDialogImage/> <MorphingDialogTitle/> <MorphingDialogSubtitle/>
 *                              <MorphingDialogDescription/> <MorphingDialogClose/>  </MorphingDialogContent>
 *   </MorphingDialog>
 *
 * Shared parts (the frame, Image, Title, Subtitle) carry a view-transition-name on whichever side shows them, so
 * the browser morphs each from its place in the card to its place in the dialog. Where View Transitions are
 * missing, the dialog grows from the card's box with a transform and a fade (WAAPI). The card is hidden (opacity)
 * while the dialog is open, so it reads as one object that moved, and the layout never shifts.
 *
 * The dialog is a native modal <dialog>: focus moves in and is trapped, the page behind is inert, Escape and a
 * click on the backdrop close it, and focus returns to the trigger. On a touch screen it also follows a finger
 * pulled down from its top (when its content is scrolled to the top) and closes past 30% of its height or on a
 * quick flick, like the kit's Sheet and Drawer; a shorter pull springs back. With reduced motion it opens and
 * closes at once.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type ImgHTMLAttributes,
  type ReactNode,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION, decideRelease, releaseVelocity, rubberBand } from "@/lib/some-uiux/motion-utils";
import { useReducedMotion } from "../illustrations/use-in-view";

type Side = "trigger" | "dialog";
type Part = "frame" | "image" | "title" | "subtitle";

interface MorphingDialogContextValue {
  open: boolean;
  /** Which side shows the shared parts right now. */
  side: Side;
  /** A view transition is running: the moving side carries the view-transition names. */
  morphing: boolean;
  base: string;
  dialogId: string;
  titleId: string;
  descId: string;
  hasTitle: boolean;
  hasDesc: boolean;
  setPresent: (part: "title" | "desc", on: boolean) => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
  dialogRef: RefObject<HTMLDialogElement | null>;
  /** True from the moment the dialog starts to close until it next opens. */
  hiding: () => boolean;
  request: (open: boolean) => void;
  /** The dialog closed by itself (a form with method="dialog", a second Escape): bring the state in line. */
  closed: () => void;
}

const MorphingDialogContext = createContext<MorphingDialogContextValue | null>(null);
/** Which side a part is rendered on. */
const SideContext = createContext<Side | null>(null);

function useMorphingDialog() {
  const ctx = useContext(MorphingDialogContext);
  if (!ctx) throw new Error("MorphingDialog parts must be inside <MorphingDialog>.");
  return ctx;
}

/* ── Pure helpers (exported for tests) ── */

/** A view-transition name from a React id: letters, digits and dashes only. */
export const transitionBase = (id: string) => `su-md-${id.replace(/[^a-zA-Z0-9-]/g, "")}`;

/** The transform that puts box `to` over box `from` (origin top left): the FLIP start of the fallback. */
export function flipFrom(from: { left: number; top: number; width: number; height: number }, to: { left: number; top: number; width: number; height: number }): string {
  const sx = to.width ? from.width / to.width : 1;
  const sy = to.height ? from.height / to.height : 1;
  return `translate(${(from.left - to.left).toFixed(2)}px, ${(from.top - to.top).toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
}

const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
const OPEN_MS = 320;
const CLOSE_MS = 240;

type StartViewTransition = (update: () => void) => { ready: Promise<void>; finished: Promise<void> };
const viewTransition = (): StartViewTransition | null => {
  const doc = document as Document & { startViewTransition?: StartViewTransition };
  return typeof doc.startViewTransition === "function" ? doc.startViewTransition.bind(doc) : null;
};

/**
 * The style that names a shared part on its current side (and nothing on the other). The trigger and the content
 * render the side's provider themselves, so they pass their side in.
 */
function useShared(part: Part, own?: Side): CSSProperties {
  const { side, base, morphing } = useMorphingDialog();
  const inherited = useContext(SideContext);
  const mine = own ?? inherited;
  if (!morphing || mine !== side) return {};
  return { viewTransitionName: `${base}-${part}`, viewTransitionClass: `su-md su-md-${part}` } as CSSProperties;
}

/* ── Root ── */

export interface MorphingDialogProps {
  children: ReactNode;
  /** Controlled open state. Leave it out to let the trigger, Escape and the close button decide. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function MorphingDialog({ children, open: controlled, onOpenChange }: MorphingDialogProps) {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<Side>("trigger");
  const [morphing, setMorphing] = useState(false);
  const seq = useRef(0);
  const [present, setPresentState] = useState({ title: false, desc: false });
  const id = useId();
  const base = transitionBase(id);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);
  const changeRef = useRef(onOpenChange);
  useEffect(() => {
    reducedRef.current = reduced;
    changeRef.current = onOpenChange;
  });
  const anim = useRef<Animation[]>([]);
  const hidingRef = useRef(false);
  const hiding = useCallback(() => hidingRef.current, []);

  const openRef = useRef(false);
  const commit = useCallback((next: boolean) => {
    openRef.current = next;
    flushSync(() => {
      setOpen(next);
      setSide(next ? "dialog" : "trigger");
    });
  }, []);

  // Only the dialog that is moving carries view-transition names, and only during its transition, so other cards
  // on the page are never captured (and lifted above the dialog). The latest transition clears the flag.
  const morph = useCallback((vt: StartViewTransition, update: () => void, closing: boolean) => {
    const root = document.documentElement;
    // Closing runs shorter than opening (some-uiux motion: exits are quicker); the CSS reads this marker.
    if (closing) root.dataset.suMd = "closing";
    else delete root.dataset.suMd;
    const token = ++seq.current;
    flushSync(() => setMorphing(true));
    const tr = vt(update);
    // A transition cut short by the next one rejects `ready`; that is expected, not an error.
    tr.ready.catch(() => {});
    tr.finished.finally(() => {
      if (seq.current !== token) return;
      if (root.dataset.suMd === "closing") delete root.dataset.suMd;
      setMorphing(false);
    });
  }, []);

  const show = useCallback(() => {
    const d = dialogRef.current;
    const t = triggerRef.current;
    if (!d || d.open) return;
    hidingRef.current = false;
    // A drag that closed it last time leaves the dialog where the finger let go.
    d.style.removeProperty("translate");
    d.style.removeProperty("--su-md-pull");
    const enter = () => {
      commit(true);
      if (!d.open) d.showModal();
      // showModal() focuses the first focusable element; prefer one marked data-autofocus. When that first control
      // sits below the fold (a short screen), the dialog would open scrolled past its image and title: start at the
      // top instead, with focus on the title, as the ARIA dialog pattern advises for long content.
      const auto = d.querySelector<HTMLElement>("[data-autofocus]");
      if (auto) auto.focus();
      else if (d.scrollTop > 0) {
        const title = d.querySelector<HTMLElement>("h2[data-slot='morphing-dialog-title']");
        if (title) {
          // Focusable for this once only (a lasting tabindex would make showModal pick the title every time).
          if (!title.hasAttribute("tabindex")) {
            title.tabIndex = -1;
            title.addEventListener("blur", () => title.removeAttribute("tabindex"), { once: true });
          }
          title.focus({ preventScroll: true });
          d.scrollTop = 0;
        }
      }
    };
    const vt = reducedRef.current ? null : viewTransition();
    if (reducedRef.current || !t) return enter();
    if (vt) return morph(vt, enter, false);
    // Fallback: grow from the trigger's box with a transform, fading in over the first third.
    enter();
    for (const a of anim.current) a.cancel();
    const opts = { duration: OPEN_MS, easing: EASE_OUT };
    anim.current = [
      d.animate(
        [
          { transform: flipFrom(t.getBoundingClientRect(), d.getBoundingClientRect()), transformOrigin: "0 0", opacity: 0 },
          { opacity: 1, offset: 0.35 },
          { transform: "none", transformOrigin: "0 0", opacity: 1 },
        ],
        opts,
      ),
      d.animate({ opacity: [0, 1] }, { ...opts, pseudoElement: "::backdrop" }),
    ];
  }, [commit, morph]);

  const hide = useCallback(() => {
    const d = dialogRef.current;
    const t = triggerRef.current;
    if (!d || !d.open) return;
    hidingRef.current = true;
    const leave = () => {
      commit(false);
      if (d.open) d.close();
      t?.focus({ preventScroll: true });
    };
    const vt = reducedRef.current ? null : viewTransition();
    if (reducedRef.current || !t) return leave();
    if (vt) return morph(vt, leave, true);
    for (const a of anim.current) a.cancel();
    const opts: KeyframeAnimationOptions = { duration: CLOSE_MS, easing: EASE_OUT, fill: "forwards" };
    const shrink = d.animate(
      [
        { transform: "none", transformOrigin: "0 0", opacity: 1 },
        { opacity: 1, offset: 0.6 },
        { transform: flipFrom(t.getBoundingClientRect(), d.getBoundingClientRect()), transformOrigin: "0 0", opacity: 0 },
      ],
      opts,
    );
    anim.current = [shrink, d.animate({ opacity: [1, 0] }, { ...opts, pseudoElement: "::backdrop" })];
    shrink.onfinish = () => {
      leave();
      for (const a of anim.current) a.cancel();
      anim.current = [];
    };
  }, [commit, morph]);

  const request = useCallback(
    (next: boolean) => {
      if (controlled === undefined) (next ? show : hide)();
      changeRef.current?.(next);
    },
    [controlled, show, hide],
  );

  const closed = useCallback(() => {
    // Our own close has already committed; this only catches a dialog that closed by itself.
    if (!openRef.current || !dialogRef.current || dialogRef.current.open) return;
    for (const a of anim.current) a.cancel();
    anim.current = [];
    commit(false);
    triggerRef.current?.focus({ preventScroll: true });
    changeRef.current?.(false);
  }, [commit]);

  // Controlled: follow the prop. Opening and closing flush React synchronously (the view transition needs the new
  // DOM inside its callback), which React forbids inside an effect, so it runs in a microtask and reads the latest
  // prop then, so quick toggles settle on the last value.
  const controlledRef = useRef(controlled);
  useEffect(() => {
    controlledRef.current = controlled;
    if (controlled === undefined) return;
    queueMicrotask(() => {
      if (controlledRef.current === undefined) return;
      if (controlledRef.current) show();
      else hide();
    });
  }, [controlled, show, hide]);

  const setPresent = useCallback((part: "title" | "desc", on: boolean) => {
    setPresentState((p) => (p[part] === on ? p : { ...p, [part]: on }));
  }, []);

  const value = useMemo<MorphingDialogContextValue>(
    () => ({
      open,
      side,
      morphing,
      base,
      dialogId: `${base}-dialog`,
      titleId: `${base}-title`,
      descId: `${base}-desc`,
      hasTitle: present.title,
      hasDesc: present.desc,
      setPresent,
      triggerRef,
      dialogRef,
      hiding,
      request,
      closed,
    }),
    [open, side, morphing, base, present, setPresent, hiding, request, closed],
  );

  return <MorphingDialogContext.Provider value={value}>{children}</MorphingDialogContext.Provider>;
}

/* ── Trigger ── */

export type MorphingDialogTriggerProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type">;

/** The card that opens the dialog: a button. Put the shared parts in it; do not nest other buttons or links. */
export function MorphingDialogTrigger({ className, style, onClick, children, ...rest }: MorphingDialogTriggerProps) {
  // Destructured: the refs go straight to `ref`, and the other fields are not read through an object holding refs.
  const { triggerRef, open, dialogId, request } = useMorphingDialog();
  const shared = useShared("frame", "trigger");
  return (
    <SideContext.Provider value="trigger">
      <button
        {...rest}
        ref={triggerRef}
        type="button"
        data-slot="morphing-dialog-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
        onClick={(e) => {
          onClick?.(e);
          if (!e.defaultPrevented) request(true);
        }}
        className={cn("relative cursor-pointer overflow-hidden rounded-2xl border bg-card text-left text-card-foreground", focusRing, className)}
        // Hidden while open: the card has moved into the dialog. Opacity keeps its place, so nothing shifts.
        style={{ ...style, ...shared, ...(open ? { opacity: 0 } : null) }}
      >
        {children}
      </button>
    </SideContext.Provider>
  );
}

/* ── Content ── */

export interface MorphingDialogContentProps extends Omit<HTMLAttributes<HTMLDialogElement>, "open"> {
  children: ReactNode;
}

/** Fields, sliders and anything marked data-su-no-drag keep their own touch gestures. */
const NO_DRAG = "input, textarea, select, [contenteditable=''], [contenteditable='true'], [role='slider'], [data-su-no-drag]";

/**
 * Pull down to close, on touch: a vertical pull that starts while the dialog (and any scroller under the finger) is
 * scrolled to the top moves the dialog with the finger and fades the backdrop; anything else scrolls as usual. The
 * release closes it past 30% of its height or on a downward flick (decideRelease, as Sheet and SheetStack), else it
 * springs back. Touch events, not pointer events: the browser would take a pointer over for scrolling and cancel it.
 */
function usePullToClose(open: boolean, dialogRef: RefObject<HTMLDialogElement | null>, hiding: () => boolean, request: (open: boolean) => void) {
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);
  const requestRef = useRef(request);
  useEffect(() => {
    reducedRef.current = reduced;
    requestRef.current = request;
  });
  useEffect(() => {
    const d = dialogRef.current;
    if (!open || !d) return;
    type Pull = { id: number; x0: number; y0: number; mode: "idle" | "drag" | "pass"; origin: number; dy: number; samples: { x: number; t: number }[]; target: Element };
    let pull: Pull | null = null;
    let back: Animation | null = null;
    let timer = 0;
    const put = (dy: number) => {
      const y = dy >= 0 ? dy : -rubberBand(-dy, 28);
      d.style.translate = `0 ${y.toFixed(1)}px`;
      d.style.setProperty("--su-md-pull", String(Math.min(1, Math.max(0, dy) / (d.offsetHeight || 1))));
    };
    const springBack = () => {
      const from = d.style.translate;
      d.style.removeProperty("translate");
      d.style.removeProperty("--su-md-pull");
      if (!reducedRef.current && from && typeof d.animate === "function") back = d.animate([{ translate: from }, { translate: "0 0" }], { duration: MOTION.slow, easing: EASE.glide });
    };
    // A scroller between the finger and the dialog that is not at its top: the pull scrolls it instead.
    const scrolledAbove = (from: Element) => {
      for (let el: Element | null = from; el && el !== d; el = el.parentElement) {
        if (el.scrollTop > 0 && el.scrollHeight > el.clientHeight) return true;
      }
      return d.scrollTop > 0;
    };
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 1 || hiding()) {
        pull = null;
        return;
      }
      const t = e.touches[0]!;
      const target = e.target as Element;
      // A finger on the backdrop (it lands on the <dialog> itself, outside its box) taps to close; it never drags.
      const r = d.getBoundingClientRect();
      const onBackdrop = target === d && (t.clientX < r.left || t.clientX > r.right || t.clientY < r.top || t.clientY > r.bottom);
      if (onBackdrop || target.closest?.(NO_DRAG)) {
        pull = null;
        return;
      }
      back?.cancel();
      pull = { id: t.identifier, x0: t.clientX, y0: t.clientY, mode: "idle", origin: t.clientY, dy: 0, samples: [{ x: t.clientY, t: e.timeStamp }], target };
    };
    const move = (e: TouchEvent) => {
      const p = pull;
      const t = p && [...e.changedTouches].find((c) => c.identifier === p.id);
      if (!p || !t || p.mode === "pass") return;
      if (p.mode === "idle") {
        const dx = t.clientX - p.x0;
        const dy = t.clientY - p.y0;
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dx) > Math.abs(dy) || dy < 0 || scrolledAbove(p.target)) {
          p.mode = "pass";
          return;
        }
        // Counted from here, so the dialog does not jump by the slop.
        p.mode = "drag";
        p.origin = t.clientY;
      }
      e.preventDefault();
      p.dy = t.clientY - p.origin;
      p.samples.push({ x: t.clientY, t: e.timeStamp });
      if (p.samples.length > 8) p.samples.shift();
      put(p.dy);
    };
    const end = (e: TouchEvent) => {
      const p = pull;
      if (!p || ![...e.changedTouches].some((c) => c.identifier === p.id)) return;
      pull = null;
      if (p.mode !== "drag") return;
      const v = releaseVelocity(p.samples, e.timeStamp);
      if (e.type === "touchend" && p.dy > 0 && decideRelease({ offset: p.dy, velocity: v, size: d.offsetHeight, threshold: 0.3, flickSpeed: 0.5 }) === 1) {
        // It closes from where the finger let go (the morph starts there). A controlled parent that keeps it open
        // gets it back in place.
        requestRef.current(false);
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          if (d.open && !hiding()) springBack();
        }, MOTION.slow);
      } else springBack();
    };
    d.addEventListener("touchstart", start, { passive: true });
    d.addEventListener("touchmove", move, { passive: false });
    d.addEventListener("touchend", end);
    d.addEventListener("touchcancel", end);
    return () => {
      d.removeEventListener("touchstart", start);
      d.removeEventListener("touchmove", move);
      d.removeEventListener("touchend", end);
      d.removeEventListener("touchcancel", end);
      window.clearTimeout(timer);
      back?.cancel();
    };
  }, [open, dialogRef, hiding]);
}

/** The dialog: a native modal <dialog> with the shared parts, the description and a close button. */
export function MorphingDialogContent({ className, style, children, onClick, ...rest }: MorphingDialogContentProps) {
  const { open, dialogRef, hiding, request, closed, dialogId, hasTitle, titleId, hasDesc, descId } = useMorphingDialog();
  const shared = useShared("frame", "dialog");
  usePullToClose(open, dialogRef, hiding, request);
  return (
    <SideContext.Provider value="dialog">
      <dialog
        {...rest}
        ref={dialogRef}
        id={dialogId}
        data-slot="morphing-dialog"
        data-su-md=""
        aria-labelledby={hasTitle ? titleId : undefined}
        aria-describedby={hasDesc ? descId : undefined}
        onCancel={(e) => {
          e.preventDefault();
          request(false);
        }}
        onClose={closed}
        onClick={(e) => {
          onClick?.(e);
          // A click on the backdrop lands on the dialog element itself, outside its box.
          if (e.target !== e.currentTarget) return;
          const r = e.currentTarget.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) request(false);
        }}
        className={cn(
          "m-auto max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100%-2rem))] overflow-y-auto overscroll-contain rounded-3xl border bg-popover p-0 text-popover-foreground shadow-[0_24px_64px_-16px_rgb(0_0_0/0.35)]",
          // The backdrop fades as the dialog is pulled down (--su-md-pull, 0 to 1).
          "backdrop:bg-black/40 backdrop:opacity-[calc(1-var(--su-md-pull,0)*0.6)]",
          className,
        )}
        style={{ ...style, ...shared }}
      >
        {children}
      </dialog>
    </SideContext.Provider>
  );
}

/* ── Shared parts ── */

export type MorphingDialogImageProps = ImgHTMLAttributes<HTMLImageElement>;

/**
 * The shared image. In the trigger it is decorative (empty alt), since the card is named by its title; in the
 * dialog it keeps your `alt`.
 */
export function MorphingDialogImage({ className, style, alt = "", ...rest }: MorphingDialogImageProps) {
  const shared = useShared("image");
  const mine = useContext(SideContext);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img {...rest} alt={mine === "trigger" ? "" : alt} data-slot="morphing-dialog-image" className={cn("block object-cover", className)} style={{ ...style, ...shared }} />
  );
}

export type MorphingDialogTextProps = HTMLAttributes<HTMLElement>;

/** The shared title: a span in the trigger, the dialog's h2 (its accessible name) in the dialog. */
export function MorphingDialogTitle({ className, style, ...rest }: MorphingDialogTextProps) {
  const ctx = useMorphingDialog();
  const shared = useShared("title");
  const mine = useContext(SideContext);
  const inDialog = mine === "dialog";
  const { setPresent } = ctx;
  useLayoutEffect(() => {
    if (!inDialog) return;
    setPresent("title", true);
    return () => setPresent("title", false);
  }, [inDialog, setPresent]);
  // outline-none: the dialog may focus its title when it opens (see show); it is never a Tab stop.
  if (inDialog) return <h2 {...rest} id={ctx.titleId} data-slot="morphing-dialog-title" className={cn("w-fit text-lg font-semibold tracking-tight outline-none", className)} style={{ ...style, ...shared }} />;
  return <span {...rest} data-slot="morphing-dialog-title" className={cn("block w-fit font-medium", className)} style={{ ...style, ...shared }} />;
}

/** The shared subtitle: a line under the title on both sides. */
export function MorphingDialogSubtitle({ className, style, ...rest }: MorphingDialogTextProps) {
  const shared = useShared("subtitle");
  return <span {...rest} data-slot="morphing-dialog-subtitle" className={cn("block w-fit text-muted-foreground", className)} style={{ ...style, ...shared }} />;
}

/** The dialog's body text (not shared: it arrives with the dialog). It becomes the dialog's description. */
export function MorphingDialogDescription({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  const ctx = useMorphingDialog();
  const { setPresent } = ctx;
  useLayoutEffect(() => {
    setPresent("desc", true);
    return () => setPresent("desc", false);
  }, [setPresent]);
  return <div {...rest} id={ctx.descId} data-slot="morphing-dialog-description" className={cn("text-[13.5px] leading-relaxed text-muted-foreground", className)} />;
}

export interface MorphingDialogCloseProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> {
  /** Accessible name. Default "Close". */
  label?: string;
}

/** The close button, top right by default, on a frosted disc so it reads over an image. */
export function MorphingDialogClose({ label = "Close", className, onClick, children, ...rest }: MorphingDialogCloseProps) {
  const ctx = useMorphingDialog();
  return (
    <button
      {...rest}
      type="button"
      aria-label={label}
      data-slot="morphing-dialog-close"
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) ctx.request(false);
      }}
      className={cn(
        "absolute top-3 right-3 grid size-8 place-items-center rounded-full border bg-background/80 text-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-background pointer-coarse:size-10",
        focusRing,
        className,
      )}
    >
      {children ?? (
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
          <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )}
    </button>
  );
}
