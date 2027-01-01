"use client";

import { usePathname } from "next/navigation";
import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { Star } from "lucide-react";
import { buttonClass, Button } from "@/components/ui/some-uiux/button";
import { SITE_FONT } from "@/components/site/font";
import { track } from "@/lib/auth/client";
import { STAR_REPO_URL } from "@/lib/auth/config";
import { noteStarClicked, noteStarDismissed, noteStarShown, starCount } from "@/lib/auth/star";
import { coversControl, freePlace } from "@/lib/free-place";
import "@/components/docs/kit.css";

/** The card's entrance: a short rise and fade, opacity only with reduced motion. Out of the flow, so it never moves the page. */
const MOTION = `
[data-su-star]{opacity:0;translate:0 8px;visibility:hidden}
[data-su-star][data-on]{opacity:1;translate:0 0;visibility:visible;transition:opacity var(--su-dur,180ms) var(--su-ease-out,cubic-bezier(.22,1,.36,1)),translate var(--su-dur,180ms) var(--su-ease-out,cubic-bezier(.22,1,.36,1))}
@media (prefers-reduced-motion:reduce){[data-su-star],[data-su-star][data-on]{translate:0 0;transition-property:opacity}}
@media print{[data-su-star]{display:none}}
`;

/** How long the page has to be still before the card looks for a place, ms. */
const SETTLED = 300;
/** The message that something was copied goes first, ms. */
const AFTER_MESSAGE = 2900;

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

/**
 * A quiet card after a signed-in copy, asking for a GitHub star. It does not take focus or block the page; Escape
 * inside it, or "Maybe later", counts as a dismissal. Gone for good after a click or two dismissals (see lib/auth/star).
 *
 * It stands where it covers no control, and waits for such a place when there is none. Then it belongs to the page: it
 * scrolls away with it, under the header and the phone's bar. It goes with the next page.
 */
export function StarPrompt({ onClose }: { onClose: () => void }) {
  const titleId = useId();
  const [count, setCount] = useState<number | null>(null);

  const card = useRef<HTMLElement>(null);
  const [at, setAt] = useState<[left: number, top: number] | null>(null);
  const place = useEffectEvent(() => {
    const el = card.current;
    if (!el || (at && !coversControl(el))) return;
    const free = freePlace(el);
    if (free && !at) {
      noteStarShown();
      track({ type: "star_prompt_shown" });
    }
    setAt(free && [free[0] + window.scrollX, free[1] + window.scrollY]);
  });
  useEffect(() => {
    let timer = 0;
    const from = performance.now() + AFTER_MESSAGE;
    const soon = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(place, Math.max(SETTLED, from - performance.now()));
    };
    soon();
    const ro = new ResizeObserver(soon);
    ro.observe(document.body);
    const events = ["scroll", "resize", "click", "keyup"] as const;
    for (const e of events) window.addEventListener(e, soon, { passive: true });
    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
      for (const e of events) window.removeEventListener(e, soon);
    };
  }, []);

  const path = usePathname();
  const [cameOn] = useState(path);
  const gone = useEffectEvent(() => at && onClose());
  useEffect(() => {
    if (path !== cameOn) gone();
  }, [path, cameOn]);

  useEffect(() => {
    let live = true;
    void starCount().then((n) => {
      if (live) setCount(n);
    });
    return () => {
      live = false;
    };
  }, []);

  const later = () => {
    noteStarDismissed();
    onClose();
  };

  return (
    <>
      <style href="su-star-prompt" precedence="default">
        {MOTION}
      </style>
      <section
        ref={card}
        data-su-star=""
        data-on={at ? "" : undefined}
        style={at ? { left: at[0], top: at[1] } : { left: 0, top: 0 }}
        aria-labelledby={titleId}
        onKeyDown={(e) => {
          if (e.key === "Escape") later();
        }}
        className={`site site-g site-plain site-kit ${SITE_FONT} absolute z-10 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border bg-popover p-4 text-popover-foreground shadow-[0_24px_64px_-16px_rgb(0_0_0/0.35)]`}
      >
        <div className="flex gap-3" aria-live="polite">
          <span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-xl bg-muted">
            <Star className="size-[18px]" fill="currentColor" strokeWidth={1.5} />
          </span>
          <div className="min-w-0">
            <h2 id={titleId} className="text-[1.0625rem] font-[640] tracking-tight">
              Enjoying some-uiux?
            </h2>
            <p className="mt-0.5 leading-relaxed text-muted-foreground">A star on GitHub helps others find it.</p>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={later}>
            Maybe later
          </Button>
          <a
            href={STAR_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              noteStarClicked();
              track({ type: "star_prompt_clicked" });
              onClose();
            }}
            className={buttonClass("primary", "md")}
          >
            <Star aria-hidden="true" className="size-4" />
            Star on GitHub
            {count !== null && (
              <>
                <span aria-hidden="true" className="ml-0.5 rounded-md bg-background/15 px-1.5 py-px text-[12px] font-medium tabular-nums">
                  {compact.format(count)}
                </span>
                <span className="sr-only">, {count} stars</span>
              </>
            )}
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
      </section>
    </>
  );
}
