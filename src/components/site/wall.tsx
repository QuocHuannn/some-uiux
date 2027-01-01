import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { wallPlan, type WallCell } from "@/lib/wall";
import { Tile } from "./tile";
import { WallClips } from "./wall-clips";
import type { Thing } from "./thing";

const area = ([r, c, span]: WallCell) => `${r} / ${c} / span ${span} / span ${span}`;

/**
 * Things on a wall: two columns on a phone, four from 720px, `wide` of them from 1700px. About one in six is big, by merit,
 * and the last row is full (src/lib/wall.ts). The order of the HTML is the order of the list. Things with a clip play while
 * they are well in view, at most five at a time, never with reduced motion. Works on the server and in the browser.
 */
export function Wall({ things, wide = 6, ranked = false, clips = true, className }: { things: Thing[]; /** Columns from 1700px: 6 across the page, 5 beside a rail. */ wide?: 5 | 6; /** A search's answer: the first thing is a big one. */ ranked?: boolean; clips?: boolean; className?: string }) {
  const merits = things.map((t) => t.merit);
  const [two, four, most] = [2, 4, wide].map((cols) => wallPlan(merits, cols, ranked));
  const wall = (
    <div className={cn("site-wall", className)} style={{ "--site-cols": wide } as CSSProperties}>
      {things.map((t, i) => (
        <Tile
          key={t.slug}
          thing={t}
          big={[two[i][2] === 2 && "2", four[i][2] === 2 && "4", most[i][2] === 2 && "w"].filter(Boolean).join(" ")}
          style={{ "--site-at2": area(two[i]), "--site-at4": area(four[i]), "--site-atw": area(most[i]) } as CSSProperties}
        />
      ))}
    </div>
  );
  return clips && things.some((t) => t.clip) ? <WallClips>{wall}</WallClips> : wall;
}
