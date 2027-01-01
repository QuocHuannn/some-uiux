import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { SaveButton } from "./save-button";
import { ThingLink } from "./thing-link";
import { ThingPic } from "./thing-pic";
import { cropVars, groundVars, type Thing } from "./thing";

/**
 * A thing: its picture on its ground, cropped to the part that matters, and under it its name, what it is, and Save.
 * Looks and size are the same wherever it stands (tile.css). Works on the server and in the browser.
 */
export function Tile({ thing, style, off, className }: { thing: Thing; style?: CSSProperties; /** At how many columns it is left out (Wall sets it). */ off?: string; className?: string }) {
  return (
    <article className={cn("site-tile site-g", className)} style={{ ...groundVars(thing.ground), ...style }} data-slug={thing.slug} data-clip={thing.clip ? thing.n : undefined} data-off={off || undefined}>
      <ThingLink
        slug={thing.slug}
        picture={
          <span className="site-pic" data-crop={thing.crop ? "" : undefined} style={cropVars(thing.crop)}>
            <ThingPic thing={thing} sizes={thing.crop ? `calc(${(1000 / thing.crop[2]).toFixed(2)} * max(300px, min(92vw, 390px)))` : "390px"} />
          </span>
        }
      >
        <span className="site-cap">
          <b className={thing.isNew ? "site-new" : undefined}>{thing.title}</b>
          <span>{thing.line}</span>
        </span>
      </ThingLink>
      <SaveButton slug={thing.slug} title={thing.title} small />
    </article>
  );
}
