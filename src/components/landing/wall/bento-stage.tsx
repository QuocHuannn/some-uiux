"use client";

import dynamic from "next/dynamic";
import { startTransition, useEffect, useState } from "react";
import type { Counts } from "../data";
import { useNear } from "../stage/use-near";

/** The grid's rendered height at each layout (a swipe row below 768px), so nothing below moves while it loads. */
const HOLD = "h-[749px] min-[430px]:h-[683px] min-[520px]:h-[654px] md:h-[2021px] lg:h-[1286px]";
const Hold = () => <div aria-hidden="true" className={HOLD} />;

const BentoTiles = dynamic(() => import("./bento-tiles").then((m) => m.BentoTiles), { ssr: false, loading: Hold });

/**
 * The bento's nine demos load and mount well before they scroll into view (1200px ahead), in an idle moment and as
 * a non-urgent update, so neither the first load nor the scroll pays for them. A box of the grid's height holds the
 * place until the tiles have rendered: before the mount and while the chunk downloads (dynamic's `loading`), so the
 * section never collapses to its heading and nothing below moves.
 */
export function BentoStage({ counts }: { counts: Counts }) {
  const [ref, near] = useNear("1200px");
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (!near) return;
    const start = () => startTransition(() => setMounted(true));
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(start, { timeout: 800 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(start, 1);
    return () => clearTimeout(id);
  }, [near]);
  return <div ref={ref}>{mounted ? <BentoTiles counts={counts} /> : <Hold />}</div>;
}
