import { cn } from "@/lib/utils";
import { Tile } from "./tile";
import { WallClips } from "./wall-clips";
import type { Thing } from "./thing";

/** The columns a grid can have (tile.css decides by its width), and how many rows `rows` means at each: a phone shows two things. */
const COLUMNS = [1, 2, 3, 4, 5];
const off = (i: number, n: number, rows: number) =>
  COLUMNS.filter((cols) => i >= Math.max(1, Math.min(cols === 1 ? 2 * rows : rows, Math.floor(n / cols))) * cols).join(" ");

/**
 * Things in an even grid: one column on a phone, two on a tablet, three beside the library's list, up to five. All tiles
 * are one size and the order is the list's. `rows`: only so many full rows, for a first look at a longer list. Things with a
 * clip play while they are well in view, at most five at a time, never with reduced motion. Works on the server and in the
 * browser.
 */
export function Wall({ things, rows, clips = true, className }: { things: Thing[]; rows?: number; clips?: boolean; className?: string }) {
  const wall = (
    <div className={cn("site-wall-box", className)}>
      <div className="site-wall">
        {things.map((t, i) => (
          <Tile key={t.slug} thing={t} off={rows ? off(i, things.length, rows) : undefined} />
        ))}
      </div>
    </div>
  );
  return clips && things.some((t) => t.clip) ? <WallClips>{wall}</WallClips> : wall;
}
