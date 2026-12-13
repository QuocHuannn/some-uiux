"use client";

import { useEffect, useRef, useState } from "react";
import { Thumb } from "@/components/landing/wall/thumb";
import { useHydrated, useSiteTheme } from "@/components/site/client-hooks";
import { cn } from "@/lib/some-uiux/utils";

/** The width a live frame lays its step out at, before it is scaled down into the box (16:10). */
const LIVE_W = 1040;

/**
 * A step, live: the step's preview page in an iframe laid out at LIVE_W and scaled to the box. It loads only near the
 * screen (the browser's lazy iframes) and takes no input: the frame around it is the link or the button.
 */
function LiveFrame({ item, n }: { item: string; n: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const theme = useSiteTheme();
  const hydrated = useHydrated();
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / LIVE_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="absolute inset-0 overflow-hidden bg-background">
      {hydrated && scale > 0 && (
        <iframe
          src={`/preview/${item}/${n}?theme=${theme}`}
          title=""
          aria-hidden="true"
          tabIndex={-1}
          loading="lazy"
          className="pointer-events-none origin-top-left border-0"
          style={{ width: LIVE_W, height: LIVE_W / 1.6, transform: `scale(${scale})` }}
        />
      )}
    </div>
  );
}

/**
 * One frame of a flow: the step's gallery picture in deployed builds (`/thumbs/flow-<slug>/<n>-<theme>`), else the
 * step itself, live and scaled down. Decorative: the caller labels the frame.
 */
export function FlowFrame({ item, n, priority, className }: { item: string; n: number; priority?: boolean; className?: string }) {
  return <Thumb slug={item} n={n} small priority={priority} clip={false} fallback={<LiveFrame item={item} n={n} />} className={cn("aspect-[16/10] w-full", className)} />;
}
