import type { CSSProperties, ReactNode } from "react";
import { groundVars } from "@/components/site/thing";
import { Tile } from "@/components/site/tile";
import { WallClips } from "@/components/site/wall-clips";
import { groundOf, things } from "@/lib/grounds";
import { FirstItemDemo, RecolourDemo } from "./prose-demos";

/** Things of the kit where the text talks about them, each on its ground: two to four in a row, two on a phone. */
export function Things({ slugs }: { slugs: string[] }) {
  const list = things(slugs);
  const row = (
    <div className="site-things" data-few={list.length < 4 || undefined} style={{ "--n": list.length } as CSSProperties}>
      {list.map((t) => (
        <Tile key={t.slug} thing={t} />
      ))}
    </div>
  );
  return list.some((t) => t.clip) ? <WallClips>{row}</WallClips> : row;
}

/** A demo drawn in the page, on the ground of the thing it shows, in the items' own font and colours. */
function Live({ slug, children, className = "" }: { slug: string; children: ReactNode; className?: string }) {
  return (
    <div className={`site-live-demo site-g site-live ${className}`} style={groundVars(groundOf(slug))}>
      <div className="site-demo">{children}</div>
    </div>
  );
}

/** What the steps of Installation lead to, running. */
export const FirstItem = () => (
  <Live slug="gift-unwrap">
    <FirstItemDemo />
  </Live>
);

/** `--su-accent` on one region, to try out. */
export const Recolour = () => (
  <Live slug="button">
    <RecolourDemo />
  </Live>
);
