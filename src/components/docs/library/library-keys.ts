import type { KeyboardEvent } from "react";
import { togglePick } from "@/components/site/picks";
import { toast } from "@/components/site/toast";

/**
 * Keys on a wall or a list of names: an arrow goes to the next thing that way, by where things are on the screen, and P picks
 * the thing. Enter opens it, as on any link.
 */
export function walk(e: KeyboardEvent<HTMLElement>) {
  if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  const from = (e.target as HTMLElement).closest<HTMLElement>("a");
  const host = from?.closest<HTMLElement>("[data-slug]");
  if (!from || !host) return;
  if (e.key === "p") {
    const name = host.dataset.name ?? from.querySelector("b")?.firstChild?.textContent ?? "It";
    toast(togglePick(host.dataset.slug!) ? `${name} is in your picks` : `${name} is no longer in your picks`);
    return;
  }
  const way = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
  if (!way) return;
  e.preventDefault();
  const [dx, dy] = way;
  const a = from.getBoundingClientRect();
  const [ax, ay] = [a.left + a.width / 2, a.top + Math.min(a.height, a.width) / 2];
  let best: HTMLElement | undefined;
  let least = Infinity;
  for (const to of e.currentTarget.querySelectorAll<HTMLElement>("[data-slug] > a, a[data-slug]")) {
    if (to === from) continue;
    const b = to.getBoundingClientRect();
    if (!b.width) continue;
    // How far past this thing's edge the other one begins, and how far off the line it is.
    const along = dx ? (dx > 0 ? b.left - a.right : a.left - b.right) : dy > 0 ? b.top - a.bottom : a.top - b.bottom;
    if (along < -2) continue;
    const off = dx ? Math.max(0, b.top - ay, ay - b.bottom) : Math.max(0, b.left - ax, ax - b.right);
    // Sideways stays in the row.
    if (dx && off > 0) continue;
    const cost = along + off * 2 + (dx ? Math.abs(b.top - a.top) : Math.abs(b.left - a.left)) / 1000;
    if (cost < least) [best, least] = [to, cost];
  }
  // At the end of a row: on to the next thing in the list.
  if (!best && dx) {
    const all = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-slug] > a, a[data-slug]")].filter((x) => x.offsetParent);
    best = all[all.indexOf(from) + dx];
  }
  best?.focus({ preventScroll: true });
  best?.scrollIntoView({ block: "nearest" });
}

let told = false;
/** Says once which keys there are, when somebody comes to the wall with the keyboard. */
export function tellKeys(el: Element) {
  if (told || !el.matches("a:focus-visible") || !el.closest("[data-slug]")) return;
  told = true;
  toast("Arrow keys go from thing to thing, Enter opens, P picks");
}
