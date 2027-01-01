import type { CSSProperties } from "react";
import { Icon } from "@/components/site/icons";
import { PickButton } from "@/components/site/pick-button";
import { groundVars, type Thing } from "@/components/site/thing";
import { ThingLink } from "@/components/site/thing-link";
import { ThingPic } from "@/components/site/thing-pic";
import { WallClips } from "@/components/site/wall-clips";
import type { TemplateItem } from "@/lib/templates";
import { templateRows, type RowCell, type RowSize } from "./template-rows";
import "./templates.css";

/** A template with its ground and picture. */
export interface TemplateThing extends TemplateItem {
  thing: Thing;
}

/** How wide a tile is drawn, for the browser to choose the file. */
const SIZES: Record<RowSize, string> = {
  w: "(min-width: 1020px) 60vw, 100vw",
  f: "(min-width: 1020px) 56vw, 100vw",
  h: "(min-width: 1020px) 42vw, (min-width: 720px) 50vw, 100vw",
  t: "(min-width: 1020px) 28vw, (min-width: 720px) 50vw, 100vw",
};

/** A whole site on its ground: its picture opens its page, "Live" opens the site alone in a new tab, the plus picks it. */
function TemplateTile({ item, cell, heading: Heading, first }: { item: TemplateThing; cell: RowCell; heading: "h2" | "h3"; first: boolean }) {
  const { slug, title, line, thing, n } = item;
  return (
    <li
      className="site-tile site-g tpl-tile"
      style={{ ...groundVars(thing.ground), "--tpl-at": cell.area } as CSSProperties}
      data-size={cell.size}
      data-full={cell.full ? "" : undefined}
      data-beside={cell.beside ? "" : undefined}
      data-slug={slug}
      data-clip={thing.clip ? thing.n : undefined}
    >
      <ThingLink
        slug={slug}
        picture={
          <span className="site-pic">
            <ThingPic thing={thing} sizes={SIZES[cell.size]} first={first} />
          </span>
        }
      >
        <span className="site-cap">
          <Heading className={thing.isNew ? "site-new" : undefined}>
            {title}
            {thing.isNew && <span className="sr-only"> (new)</span>}
          </Heading>
          <span>{line}</span>
          {cell.size === "w" && <span data-more="">{item.description}</span>}
        </span>
      </ThingLink>
      {n !== null && (
        <a href={`/preview/${slug}/${n}`} target="_blank" rel="noopener" className="tpl-live">
          Live
          <span className="sr-only"> site of {title} (opens a new tab)</span>
          <Icon name="out" />
        </a>
      )}
      <PickButton slug={slug} title={title} />
    </li>
  );
}

/**
 * Whole sites in full rows: large ones with two beside them, thirds, halves. `label` names the list. `single`: one a row on a
 * phone (a kind's own page); else one across and two beside each other. `first`: it is on the first screen.
 */
export function TemplateWall({ items, label, heading = "h3", mirror, single = false, first = false }: { items: TemplateThing[]; label: string; heading?: "h2" | "h3"; mirror?: boolean; single?: boolean; first?: boolean }) {
  const cells = templateRows(items.length, mirror);
  const wall = (
    <ul aria-label={label} className="tpl-wall" data-single={single ? "" : undefined}>
      {items.map((item, i) => (
        <TemplateTile key={item.slug} item={item} cell={cells[i]} heading={heading} first={first && i < 3} />
      ))}
    </ul>
  );
  return items.some((i) => i.thing.clip) ? <WallClips>{wall}</WallClips> : wall;
}
