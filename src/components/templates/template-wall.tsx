import { SaveButton } from "@/components/site/save-button";
import { groundVars, type Thing } from "@/components/site/thing";
import { ThingLink } from "@/components/site/thing-link";
import { ThingPic } from "@/components/site/thing-pic";
import { WallClips } from "@/components/site/wall-clips";
import type { TemplateItem } from "@/lib/templates";
import "./shelf.css";

/** A template with its ground and picture. */
export interface TemplateThing extends TemplateItem {
  thing: Thing;
}

/**
 * Whole sites on the shelf, all one size: the picture, the name and the sentence open its page, which begins with the site
 * running; "Save" keeps it. `swipe`: one row, which a phone swipes; its fourth shows where it fills the row. `first`: it is on
 * the first screen.
 */
export function TemplateWall({ items, label, heading: Heading = "h3", swipe = false, first = false }: { items: TemplateThing[]; label: string; heading?: "h2" | "h3"; swipe?: boolean; first?: boolean }) {
  const wall = (
    <ul aria-label={label} className="shelf" data-swipe={swipe ? "" : undefined}>
      {items.map(({ slug, title, line, thing }, i) => (
        <li key={slug} className="site-g shelf-tile tpl-tile" style={groundVars(thing.ground)} data-fourth={swipe && i === 3 ? "" : undefined} data-slug={slug} data-clip={thing.clip ? thing.n : undefined}>
          <ThingLink
            slug={slug}
            picture={
              <span className="site-pic">
                <ThingPic thing={thing} sizes="(min-width: 1700px) 22vw, (min-width: 1020px) 28vw, (min-width: 720px) 48vw, 96vw" first={first && i < 3} />
              </span>
            }
          >
            <span className="shelf-cap">
              <Heading>
                {title}
                {thing.isNew && <small className="shelf-new">New</small>}
              </Heading>
              <span className="shelf-say">{line}</span>
            </span>
          </ThingLink>
          <SaveButton slug={slug} title={title} small className="shelf-save" />
        </li>
      ))}
    </ul>
  );
  return items.some((i) => i.thing.clip) ? <WallClips>{wall}</WallClips> : wall;
}
