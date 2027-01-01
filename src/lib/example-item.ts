import type { ItemMeta } from "@/content/types";

/**
 * The registry item an example needs when that is not the page's main one: the Testimonials page installs `testimonials`,
 * its carousel example `testimonials-carousel`. Undefined for every other example. An example also names what only its demo
 * uses (`button`, `switch`); only the page's own items (`meta.registry`) count.
 */
export function exampleItem(meta: ItemMeta, n: number): string | undefined {
  const name = meta.examples[n]?.registry.find((x) => meta.registry.includes(x));
  return name === meta.registry[0] ? undefined : name;
}
