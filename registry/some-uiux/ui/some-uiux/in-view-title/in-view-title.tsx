"use client";
/** @registry name="in-view-title" type="ui" title="In-View Title" description="A section title that reveals itself once it scrolls into view: words sharpen out of a blur, rise out of a clip word by word or line by line, open from tight letter spacing, or are uncovered by a soft-edged wipe. Titles already scrolled past show at once." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/in-view-title/in-view-title.tsx via https://uiarc.dev/r/in-view-title.json (fetched 2026-12-15).

import { Fragment, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export type InViewTitleVariant = "blur" | "word" | "line" | "tracking" | "wipe";

export interface InViewTitleProps {
  text: string;
  /** "blur" (default) sharpens word by word; "word" and "line" rise out of a clip; "tracking" opens tight letter spacing; "wipe" uncovers it through a soft edge. */
  variant?: InViewTitleVariant;
  /** The heading level. Default "h2". */
  as?: "h1" | "h2" | "h3" | "h4";
  /** Line breaks for the "line" variant. Default the whole text as one line. */
  lines?: string[];
  /** Reveal only the first time (default), or hide when it leaves and reveal again on every entry. */
  once?: boolean;
  /** Id on the heading, for anchors and aria-labelledby. */
  id?: string;
  /** On the wrapper: size and weight the title here. */
  className?: string;
}

/** When scripts arrive later than this, the stylesheet fallback has already shown the title, so it stays put instead of animating again. */
const FALLBACK_MS = 2400;
/** Horizontal distance per step from a word's centre each letter starts from in the tracking variant. */
const TRACK_EM = 0.06;
/** Seconds a piece takes to settle; blur clears at 78% of it and opacity leads at 56%, so text is readable before it has fully arrived. */
const SETTLE: Record<InViewTitleVariant, number> = { blur: 0.8, word: 0.8, line: 0.86, tracking: 0.9, wipe: 0.9 };
/** Words that join or reorder (right-to-left and Indic scripts) move as one piece in the tracking variant. */
const WHOLE_WORD = /[\u0590-\u08FF\u0900-\u0DFF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
const graphemes = (s: string) => (segmenter ? Array.from(segmenter.segment(s), (g) => g.segment) : Array.from(s));

const ENTER = "cubic-bezier(.16,1,.3,1)";
const STANDARD = "cubic-bezier(.22,1,.36,1)";
/**
 * Hidden states and transitions per variant. Showing staggers each piece by --su-ivt-d; hiding is a quick 140ms fade
 * with no stagger. Reduced motion leaves every piece in place. Server-rendered titles start hidden and show on their own
 * after 2.4s (su-ivt-settle) if scripts have not taken over.
 */
const CSS = `
[data-su-ivt] [data-part] { display: inline-block; }
[data-su-ivt] [data-clip] { display: inline-block; overflow: hidden; vertical-align: top; padding: .08em .14em .2em; margin: -.08em -.14em -.2em; }
[data-su-ivt] [data-line] { display: block; overflow: hidden; padding: .06em .12em .18em; margin: -.06em -.12em -.18em; }
[data-su-ivt] [data-wipe] { display: inline-block; max-width: 100%; vertical-align: top; padding: .1em .12em .22em; margin: -.1em -.12em -.22em; -webkit-mask-image: linear-gradient(90deg, #000 44%, transparent 56%); mask-image: linear-gradient(90deg, #000 44%, transparent 56%); -webkit-mask-size: 230% 100%; mask-size: 230% 100%; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; -webkit-mask-position: 0% 0; mask-position: 0% 0; }
[data-su-ivt] [data-wipe]:dir(rtl) { -webkit-mask-image: linear-gradient(270deg, #000 44%, transparent 56%); mask-image: linear-gradient(270deg, #000 44%, transparent 56%); -webkit-mask-position: 100% 0; mask-position: 100% 0; }
@media (prefers-reduced-motion: no-preference) {
  [data-su-ivt] [data-part] { transition: transform var(--su-ivt-t) ${ENTER} var(--su-ivt-d, 0s), filter calc(var(--su-ivt-t) * .78) ${ENTER} var(--su-ivt-d, 0s), opacity calc(var(--su-ivt-t) * .56) ${STANDARD} var(--su-ivt-d, 0s), -webkit-mask-position var(--su-ivt-t) ${STANDARD} var(--su-ivt-d, 0s), mask-position var(--su-ivt-t) ${STANDARD} var(--su-ivt-d, 0s); }
  [data-su-ivt][data-shown="false"] [data-part] { transition-duration: 140ms; transition-delay: 0s; transition-timing-function: ${STANDARD}; }
  [data-su-ivt][data-instant] [data-part] { transition: none; }
  [data-su-ivt][data-variant="blur"][data-shown="false"] [data-part] { opacity: 0; transform: translateY(.2em); filter: blur(8px); }
  [data-su-ivt][data-variant="word"][data-shown="false"] [data-part] { opacity: 0; transform: translateY(.9em); }
  [data-su-ivt][data-variant="line"][data-shown="false"] [data-part] { opacity: 0; transform: translateY(112%); }
  [data-su-ivt][data-variant="tracking"][data-shown="false"] [data-part="word"] { opacity: 0; filter: blur(4px); }
  [data-su-ivt][data-variant="tracking"][data-shown="false"] [data-part="letter"] { transform: translateX(var(--su-ivt-x, 0)); }
  [data-su-ivt][data-variant="wipe"][data-shown="false"] [data-part] { -webkit-mask-position: 100% 0; mask-position: 100% 0; transform: translateX(-.12em); }
  [data-su-ivt][data-variant="wipe"][data-shown="false"] [data-part]:dir(rtl) { -webkit-mask-position: 0% 0; mask-position: 0% 0; transform: translateX(.12em); }
  [data-su-ivt][data-pending] [data-part] { animation: su-ivt-settle .4s ${ENTER} ${FALLBACK_MS}ms forwards; }
}
`;

const subscribe = () => () => {};

/**
 * A section heading that reveals itself when 45% of it scrolls into view. Pieces move by transform, opacity, a small
 * blur or a mask, laid out at their final place first, so nothing reflows. A title already above the viewport when the
 * page loads (or scrolled past quickly) shows. Screen readers get the heading text once; the moving pieces are hidden.
 * Reduced motion shows the title at once. Words wrap like plain text.
 */
export function InViewTitle({ text, variant = "blur", as: Tag = "h2", lines, once = true, id, className }: InViewTitleProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [passed, setPassed] = useState(false);
  const reducedPref = useReducedMotion();
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  // True only for a title that was in the server HTML (hydration renders with the server snapshot).
  const [serverRendered] = useState(!hydrated);
  // A server-rendered title that hydrates after the stylesheet fallback (2.4s) has already been shown by it, so it stays
  // put instead of hiding and revealing again. Measured when this title hydrates, before the browser paints.
  const [late, setLate] = useState(false);
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the hydration moment is only known after mount, and it must be settled before paint
    if (serverRendered && performance.now() > FALLBACK_MS) setLate(true);
  }, [serverRendered]);

  useEffect(() => {
    const el = ref.current;
    // IntersectionObserver is in every browser the kit supports.
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
          setInView(true);
          if (once) io.disconnect();
        } else if (!once && !entry.isIntersecting) setInView(false);
      },
      { threshold: [0, 0.45] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once]);

  // A title the reader has already scrolled past shows, so scrolling back up never finds an empty heading. Only with
  // `once`: a title that replays on every entry is revealed by the observer each time it comes back.
  useEffect(() => {
    if (!once || inView || passed) return;
    const check = () => {
      if (ref.current && ref.current.getBoundingClientRect().top < 0) setPassed(true);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, [once, inView, passed]);

  const reduced = hydrated && reducedPref;
  const visible = reduced || late || inView || (once && passed);
  const instant = reduced || late;
  const words = text.split(/\s+/).filter(Boolean);
  const step = Math.min(0.06, 0.4 / Math.max(words.length, 1));
  const delay = (s: number) => ({ "--su-ivt-d": `${s.toFixed(3)}s` }) as CSSProperties;
  const space = (i: number, n: number) => (i < n - 1 ? " " : null);

  const block = variant === "line" || variant === "wipe";
  let body;
  if (variant === "line") {
    const list = lines?.length ? lines : [text];
    body = list.map((line, i) => (
      <span key={`${line}-${i}`} data-line="">
        <span data-part="" dir="auto" style={delay(i * 0.08)}>
          {line}
        </span>
      </span>
    ));
  } else if (variant === "word") {
    body = words.map((w, i) => (
      <Fragment key={`${w}-${i}`}>
        <span data-clip="">
          <span data-part="" style={delay(i * step)}>
            {w}
          </span>
        </span>
        {space(i, words.length)}
      </Fragment>
    ));
  } else if (variant === "tracking") {
    body = words.map((w, i) => {
      const letters = WHOLE_WORD.test(w) ? [w] : graphemes(w);
      const centre = (letters.length - 1) / 2;
      const d = delay(i * 0.032);
      return (
        <Fragment key={`${w}-${i}`}>
          <span data-part="word" className="whitespace-nowrap" style={d}>
            {letters.map((l, li) => (
              <span key={li} data-part="letter" style={{ ...d, "--su-ivt-x": `${((centre - li) * TRACK_EM).toFixed(3)}em` } as CSSProperties}>
                {l}
              </span>
            ))}
          </span>
          {space(i, words.length)}
        </Fragment>
      );
    });
  } else if (variant === "wipe") {
    body = (
      <span data-wipe="" data-part="" dir="auto">
        {text}
      </span>
    );
  } else {
    body = words.map((w, i) => (
      <Fragment key={`${w}-${i}`}>
        <span data-part="" style={delay(i * step)}>
          {w}
        </span>
        {space(i, words.length)}
      </Fragment>
    ));
  }

  return (
    <div
      ref={ref}
      data-su-ivt=""
      data-variant={variant}
      data-shown={visible}
      data-instant={instant || undefined}
      data-pending={hydrated ? undefined : ""}
      className={cn("min-w-0 text-foreground", className)}
      style={{ "--su-ivt-t": `${SETTLE[variant]}s` } as CSSProperties}
    >
      <style href="su-in-view-title" precedence="default">
        {CSS}
      </style>
      <Tag id={id}>
        <span className="sr-only">{text}</span>
        {/* dir=auto isolates the pieces, so a right-to-left title keeps its word order in any page direction. The block
            variants set it on each line instead, so the lines still align to the heading's side, not the text's. */}
        <span aria-hidden="true" dir={block ? undefined : "auto"} className={block ? "block" : undefined}>
          {body}
        </span>
      </Tag>
    </div>
  );
}

export default InViewTitle;
