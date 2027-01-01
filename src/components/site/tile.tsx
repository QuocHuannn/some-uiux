import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { PickButton } from "./pick-button";
import { ThingLink } from "./thing-link";
import { ThingPic } from "./thing-pic";
import { groundVars, type Thing } from "./thing";

/**
 * A thing on its ground: picture, name, and a plus to pick it. No border, no shadow, no tags; a big tile of a wall also
 * says one sentence (site.css decides that by width). Works on the server and in the browser.
 */
export function Tile({ thing, style, big, className }: { thing: Thing; /** Its place on a wall (Wall sets it). */ style?: CSSProperties; /** At which widths it is a big one: "2", "4", "w". */ big?: string; className?: string }) {
  return (
    <article className={cn("site-tile site-g", className)} style={{ ...groundVars(thing.ground), ...style }} data-big={big || undefined} data-whole={thing.ground.l[2] === "o" ? "" : undefined} data-slug={thing.slug} data-clip={thing.clip ? thing.n : undefined}>
      <ThingLink
        slug={thing.slug}
        picture={
          <span className="site-pic">
            <ThingPic thing={thing} sizes={big ? "(min-width: 720px) 42vw, 96vw" : "(min-width: 1700px) 18vw, (min-width: 720px) 24vw, 48vw"} />
          </span>
        }
      >
        <span className="site-cap">
          <b className={thing.isNew ? "site-new" : undefined}>
            {thing.title}
            {thing.isNew && <span className="sr-only"> (new)</span>}
          </b>
          <span>{thing.line}</span>
        </span>
      </ThingLink>
      <PickButton slug={thing.slug} title={thing.title} />
    </article>
  );
}
