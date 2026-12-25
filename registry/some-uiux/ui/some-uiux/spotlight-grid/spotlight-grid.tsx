"use client";
/**
 * Spotlight Grid: cards for a features section. With a mouse, a glow trails the cursor and catches each card's edge;
 * hovering or focusing a card animates its little preview, and pressing it expands that card with a springy bounce
 * until it fills the grid as a usable panel. Closing folds the panel back down into the card.
 *
 * The glow position comes from two springs that set CSS custom properties, so moving the mouse causes no React work.
 * A preview animates only while its card is active; touch screens and reduced motion get its final frame.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, MotionStyle, springEasing, type SpringHandle } from "@/lib/some-uiux/motion";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { SAMPLE_CARDS, type SpotlightGridCard } from "./spotlight-grid-cards";

export type { SpotlightGridCard } from "./spotlight-grid-cards";
export { SAMPLE_CARDS } from "./spotlight-grid-cards";

export interface SpotlightGridProps {
  title?: string;
  /** One line under the title. Empty string hides it. */
  description?: string;
  cards?: SpotlightGridCard[];
  /** Called with the card id when a card opens, and null when it closes. */
  onOpenChange?: (id: string | null) => void;
  className?: string;
}

/** Opening: a spring with a small bounce. Closing: the glide spring, no overshoot. */
const OPEN = springEasing({ stiffness: 320, damping: 24 });
const CLOSE = springEasing({ stiffness: 420, damping: 40 });
const LIGHT = { stiffness: 260, damping: 30, rest: 0.5 };

const SPAN = { regular: "", tall: "@lg:col-span-2 @3xl:col-span-1 @3xl:row-span-2", wide: "@lg:col-span-2" } as const;

export function SpotlightGrid(props: SpotlightGridProps) {
  // Data that comes after the sample starts afresh.
  return <SpotlightGridView key={props.cards ? "data" : "sample"} {...props} />;
}

function SpotlightGridView({
  cards = SAMPLE_CARDS,
  // Beside your own cards nothing is written about the sample tool.
  title = cards === SAMPLE_CARDS ? "What keeps working after the issue leaves your outbox" : "A closer look",
  description = cards === SAMPLE_CARDS ? "A newsletter tool in four parts, each with the screen it really opens." : undefined,
  onOpenChange,
  className,
}: SpotlightGridProps) {
  const uid = useId();
  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const cardEls = useRef<(HTMLLIElement | null)[]>([]);
  const cardBtns = useRef<(HTMLButtonElement | null)[]>([]);
  const reduced = useReducedMotion();
  const [hot, setHot] = useState(-1);
  const [open, setOpen] = useState(-1);
  const [closing, setClosing] = useState(false);
  const [coarse, setCoarse] = useState(false);
  const [message, setMessage] = useState("");
  const morph = useRef<Animation | null>(null);

  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const mq = matchMedia("(hover: none)");
    const on = () => setCoarse(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  /* ── Pointer light ── */
  const springs = useRef<{ x: SpringHandle; y: SpringHandle } | null>(null);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const x = createSpring(0, { config: LIGHT, onUpdate: (v) => el.style.setProperty("--su-sx", `${v.toFixed(1)}px`) });
    const y = createSpring(0, { config: LIGHT, onUpdate: (v) => el.style.setProperty("--su-sy", `${v.toFixed(1)}px`) });
    springs.current = { x, y };
    return () => {
      x.stop();
      y.stop();
      springs.current = null;
    };
  }, []);

  // Each card's offset in the stage, so the light can be drawn in the card's own coordinates.
  const measure = useCallback(() => {
    cardEls.current.forEach((el) => {
      if (!el) return;
      el.style.setProperty("--su-cx", `${el.offsetLeft}px`);
      el.style.setProperty("--su-cy", `${el.offsetTop}px`);
    });
  }, []);
  useLayoutEffect(() => {
    measure();
    const el = stage.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, cards.length]);

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || reduced || !stage.current) return;
    const box = stage.current.getBoundingClientRect();
    const s = springs.current;
    if (!s) return;
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    // The first move after entering jumps there, so the light never sweeps in from a corner.
    if (!stage.current.dataset.lit) {
      s.x.jump(x);
      s.y.jump(y);
      stage.current.dataset.lit = "";
    } else {
      s.x.set(x);
      s.y.set(y);
    }
  };
  const onPointerLeave = () => {
    if (stage.current) delete stage.current.dataset.lit;
    setHot(-1);
  };

  /* ── Open and close ── */
  const announce = useCallback((t: string) => setMessage(t), []);

  const openCard = (i: number) => {
    morph.current?.cancel();
    setClosing(false);
    setOpen(i);
    setMessage("");
    onOpenChange?.(cards[i].id);
  };

  // Grow the panel from its card's box: translate + scale from the top-left, content fading in behind it.
  useLayoutEffect(() => {
    if (open < 0 || closing) return;
    const p = panel.current;
    const card = cardEls.current[open];
    const st = stage.current;
    // One column: open at the card's own spot with the height the detail needs, kept inside the stage.
    if (p && card && st) {
      const oneColumn = getComputedStyle(st.firstElementChild as HTMLElement).gridTemplateColumns.split(" ").length === 1;
      p.style.bottom = oneColumn ? "auto" : "";
      p.style.minHeight = oneColumn ? `${card.offsetHeight}px` : "";
      p.style.top = oneColumn ? `${Math.max(0, Math.min(card.offsetTop, st.offsetHeight - p.offsetHeight))}px` : "";
    }
    closeBtn.current?.focus({ preventScroll: true });
    p?.scrollIntoView?.({ block: "nearest" });
    if (!p || !card || reduced || typeof p.animate !== "function") return;
    const from = `translate(${card.offsetLeft - p.offsetLeft}px, ${card.offsetTop - p.offsetTop}px) scale(${card.offsetWidth / p.offsetWidth}, ${card.offsetHeight / p.offsetHeight})`;
    morph.current = p.animate([{ transform: from, borderRadius: "16px" }, { transform: "none" }], { duration: OPEN.ms, easing: OPEN.css });
    morph.current.finished?.catch(() => {});
  }, [open, closing, reduced]);

  const close = useCallback(() => {
    if (open < 0 || closing) return;
    const back = open;
    const p = panel.current;
    const card = cardEls.current[back];
    onOpenChange?.(null);
    const finish = () => {
      setOpen(-1);
      setClosing(false);
      requestAnimationFrame(() => cardBtns.current[back]?.focus());
    };
    if (!p || !card || reduced || typeof p.animate !== "function") return finish();
    setClosing(true);
    const to = `translate(${card.offsetLeft - p.offsetLeft}px, ${card.offsetTop - p.offsetTop}px) scale(${card.offsetWidth / p.offsetWidth}, ${card.offsetHeight / p.offsetHeight})`;
    morph.current?.cancel();
    const a = p.animate(
      [
        { transform: "none", opacity: 1 },
        { transform: to, opacity: 0.4 },
      ],
      { duration: CLOSE.ms, easing: CLOSE.css, fill: "forwards" },
    );
    morph.current = a;
    a.finished.then(finish, () => {});
  }, [open, closing, reduced, onOpenChange]);

  useEffect(() => () => morph.current?.cancel(), []);

  const onPanelKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    close();
  };

  const shown = open >= 0 ? cards[open] : undefined;
  const panelId = `${uid}-detail`;

  return (
    <section aria-labelledby={`${uid}-h`} className={cn("@container w-full", className)}>
      <MotionStyle />
      <header className="mb-6 max-w-2xl">
        <h2 id={`${uid}-h`} className="text-2xl font-semibold tracking-tight text-balance @lg:text-3xl">
          {title}
        </h2>
        {description ? <p className="mt-2 text-sm text-pretty text-muted-foreground @lg:text-base">{description}</p> : null}
      </header>

      <div ref={stage} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave} className="group/sg relative">
        <ul inert={open >= 0 && !closing} className={cn("grid grid-cols-1 gap-3 transition-opacity duration-(--su-dur-base) @lg:grid-cols-2 @3xl:grid-cols-3", open >= 0 && !closing && "opacity-0")}>
          {cards.map((c, i) => {
            const playing = hot === i || coarse || reduced;
            return (
              <li
                key={c.id}
                ref={(el) => {
                  cardEls.current[i] = el;
                }}
                onPointerEnter={(e) => e.pointerType === "mouse" && setHot(i)}
                onPointerLeave={() => setHot((h) => (h === i ? -1 : h))}
                className={cn(
                  "relative isolate rounded-2xl bg-border p-px has-[button:focus-visible]:outline-2 has-[button:focus-visible]:outline-offset-2 has-[button:focus-visible]:outline-ring",
                  SPAN[c.size ?? "regular"],
                )}
              >
                {/* Border light: a radial gradient behind the 1px gap, drawn in this card's coordinates. */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -z-10 rounded-2xl opacity-0 transition-opacity duration-(--su-dur-slow) group-hover/sg:opacity-100 motion-reduce:hidden"
                  style={
                    {
                      background:
                        "radial-gradient(220px circle at calc(var(--su-sx, -999px) - var(--su-cx, 0px)) calc(var(--su-sy, -999px) - var(--su-cy, 0px)), color-mix(in oklab, var(--foreground) 45%, transparent), transparent 70%)",
                    } as CSSProperties
                  }
                />
                <div className="relative flex h-full min-h-56 flex-col overflow-hidden rounded-[15px] bg-card p-5">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-(--su-dur-slow) group-hover/sg:opacity-100 motion-reduce:hidden"
                    style={{
                      background:
                        "radial-gradient(420px circle at calc(var(--su-sx, -999px) - var(--su-cx, 0px)) calc(var(--su-sy, -999px) - var(--su-cy, 0px)), color-mix(in oklab, var(--foreground) 5%, transparent), transparent 70%)",
                    }}
                  />
                  <div aria-hidden="true" className="relative min-h-28 flex-1 pb-4">
                    {/* Touch has no hover to start or stop a preview, so it gets the still end state, like reduced motion. */}
                    {c.preview({ playing, reduced: reduced || coarse })}
                  </div>
                  <h3 className="text-base font-medium">
                    <button
                      ref={(el) => {
                        cardBtns.current[i] = el;
                      }}
                      type="button"
                      aria-expanded={open === i}
                      aria-controls={open === i ? panelId : undefined}
                      onClick={() => openCard(i)}
                      onFocus={() => setHot(i)}
                      onBlur={() => setHot((h) => (h === i ? -1 : h))}
                      className="cursor-pointer text-left outline-none after:absolute after:inset-0 after:z-10 after:content-['']"
                    >
                      {c.title}
                    </button>
                  </h3>
                  <p className="relative mt-1 text-sm text-pretty text-muted-foreground">{c.blurb}</p>
                </div>
              </li>
            );
          })}
        </ul>

        {shown ? (
          <div
            ref={panel}
            id={panelId}
            role="region"
            aria-labelledby={`${panelId}-t`}
            onKeyDown={onPanelKey}
            className="absolute inset-0 origin-top-left overflow-y-auto rounded-2xl border bg-card shadow-lg"
          >
            <div className={cn("p-5 @lg:p-6", !reduced && "motion-safe:animate-[su-spotlight-grid-in_260ms_ease-out_120ms_backwards]")}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 id={`${panelId}-t`} className="text-lg font-semibold tracking-tight">
                    {shown.title}
                  </h3>
                  <p className="mt-1 text-sm text-pretty text-muted-foreground">{shown.blurb}</p>
                </div>
                <button
                  ref={closeBtn}
                  type="button"
                  aria-label={`Close ${shown.title}`}
                  onClick={close}
                  className={cn("grid size-8 flex-none cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground pointer-coarse:size-10", focusRing)}
                >
                  <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                    <path d="m4 4 8 8M12 4l-8 8" />
                  </svg>
                </button>
              </div>
              <div className="mt-6">{shown.detail({ announce, reduced })}</div>
            </div>
          </div>
        ) : null}
      </div>
      <p className="sr-only" aria-live="polite">
        {message}
      </p>
    </section>
  );
}

export default SpotlightGrid;
