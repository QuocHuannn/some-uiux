import type { CSSProperties } from "react";
import type { Thing } from "@/components/site/thing";
import { Tile } from "@/components/site/tile";
import { WallClips } from "@/components/site/wall-clips";
import { wallPlan, type WallCell } from "@/lib/wall";

/** How many of them a phone shows: a wall there is two columns, and the index follows. */
const PHONE = 12;
const area = ([r, c, span]: WallCell) => `${r} / ${c} / span ${span} / span ${span}`;

/** The shared wall (src/components/site/wall.tsx), shorter on a phone: there the plan is made for the first PHONE things. */
export function HomeWall({ things }: { things: Thing[] }) {
  const merits = things.map((t) => t.merit);
  const two = wallPlan(merits.slice(0, PHONE), 2);
  const [four, six] = [4, 6].map((cols) => wallPlan(merits, cols));
  return (
    <WallClips>
      <div className="site-wall" style={{ "--site-cols": 6 } as CSSProperties}>
        {things.map((t, i) => (
          <Tile
            key={t.slug}
            thing={t}
            className={i >= PHONE ? "home-more" : undefined}
            big={[two[i]?.[2] === 2 && "2", four[i][2] === 2 && "4", six[i][2] === 2 && "w"].filter(Boolean).join(" ")}
            style={{ ...(two[i] && { "--site-at2": area(two[i]) }), "--site-at4": area(four[i]), "--site-atw": area(six[i]) } as CSSProperties}
          />
        ))}
      </div>
    </WallClips>
  );
}
