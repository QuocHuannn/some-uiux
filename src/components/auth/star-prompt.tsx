"use client";

import { useEffect, useId, useState } from "react";
import { Star } from "lucide-react";
import { buttonClass, Button } from "@/components/ui/some-uiux/button";
import { SITE_FONT } from "@/components/site/font";
import { track } from "@/lib/auth/client";
import { STAR_REPO_URL } from "@/lib/auth/config";
import { noteStarClicked, noteStarDismissed, noteStarShown, starCount } from "@/lib/auth/star";
import "@/components/docs/kit.css";

/** The card's entrance: a short rise and fade, opacity only with reduced motion. Fixed, so it never moves the page. */
const MOTION = `
[data-su-star]{opacity:1;translate:0 0;transition:opacity var(--su-dur,180ms) var(--su-ease-out,cubic-bezier(.22,1,.36,1)),translate var(--su-dur,180ms) var(--su-ease-out,cubic-bezier(.22,1,.36,1))}
@starting-style{[data-su-star]{opacity:0;translate:0 8px}}
@media (prefers-reduced-motion:reduce){[data-su-star]{translate:0 0;transition-property:opacity}@starting-style{[data-su-star]{translate:0 0}}}
`;

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

/**
 * A quiet card after a signed-in copy, asking for a GitHub star. It does not take focus or block the page; Escape
 * inside it, or "Maybe later", counts as a dismissal. Gone for good after a click or two dismissals (see lib/auth/star).
 */
export function StarPrompt({ onClose }: { onClose: () => void }) {
  const titleId = useId();
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    noteStarShown();
    track({ type: "star_prompt_shown" });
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
        data-su-star=""
        aria-labelledby={titleId}
        onKeyDown={(e) => {
          if (e.key === "Escape") later();
        }}
        className={`site site-g site-plain site-kit ${SITE_FONT} fixed right-4 bottom-4 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border bg-popover p-5 text-popover-foreground shadow-[0_24px_64px_-16px_rgb(0_0_0/0.35)] max-sm:right-2 max-sm:bottom-2 max-sm:w-[calc(100vw-1rem)]`}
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
