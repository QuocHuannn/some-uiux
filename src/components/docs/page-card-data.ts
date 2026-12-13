import { EXAMPLES, type PageEntry } from "@/content/index.generated";
import { isDoc } from "@/lib/docs";
import type { CardItem } from "./page-card";

/*
 * Server side of PageCard: turns an index entry into the plain data a card needs. Kept apart from the card so client
 * components that render cards never pull the content index into the browser bundle.
 */

/**
 * A page's card: its first example's picture (the one the gallery shows), none for docs pages. The description is cut
 * to `maxDescription` characters, a little more than the card's two or three lines show.
 */
export function toCard(p: PageEntry, maxDescription = 220): CardItem {
  const ex = isDoc(p) ? undefined : EXAMPLES[p.slug]?.[0];
  return {
    slug: p.slug,
    title: p.title,
    description: clip(p.description, maxDescription),
    category: p.category,
    isNew: Boolean(p.isNew),
    n: ex ? ex.n : null,
  };
}

/** At most `max` characters, cut at a word: cards show two lines, so the rest would only weigh down the page data. */
function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20)).replace(/[\s,.;:–-]+$/, "")}…`;
}
