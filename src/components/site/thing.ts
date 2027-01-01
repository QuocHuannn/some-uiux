import type { CSSProperties } from "react";

/**
 * What the site's shared parts need to know of an item, as plain data: a server page hands it to client parts. Made by
 * `thing(slug)` in src/lib/grounds.ts. Nothing here reads the content index, so client code may import it.
 */

/** A ground in one theme: hue, vividness, and "c" for a picture cut out of its page or "o" for a whole one. */
export type GroundSide = [hue: number, vividness: number, picture: "c" | "o"];

export interface Ground {
  l: GroundSide;
  d: GroundSide;
}

export interface Thing {
  slug: string;
  title: string;
  /** One sentence on what it is. */
  line: string;
  /** The example its picture shows. */
  n: number;
  ground: Ground;
  /** It has a looping clip of its motion. */
  clip?: boolean;
  isNew?: boolean;
  /** How much it has to show: the big tiles of a wall are its strongest things. */
  merit: number;
}

/** The ground as the custom properties the `.site-g` class reads (src/components/site/site.css). */
export const groundVars = (g: Ground | undefined): CSSProperties =>
  (g ? { "--site-lh": g.l[0], "--site-lv": g.l[1], "--site-dh": g.d[0], "--site-dv": g.d[1] } : {}) as CSSProperties;

/** A name's stretch and how wide it is at that stretch, in em: what `.site-name` needs to fit it on one line. */
export type NameFit = [stretch: number, width: number];
export const nameVars = ([stretch, width]: NameFit): CSSProperties => ({ "--site-name-s": `${stretch}%`, "--site-name-w": width }) as CSSProperties;
