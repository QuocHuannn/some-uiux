/** Somewhere in the window where a box covers nothing anybody can press. */

const CONTROLS = 'a[href], button, input, select, textarea, summary, label, iframe, video[controls], [role="button"], [tabindex]:not([tabindex="-1"])';
const HEADINGS = "h1, h2, h3";
const REST = "p, li, pre, img, video, canvas";
const STEP = 12;
const GAP = 8;

type Box = [left: number, top: number, right: number, bottom: number];
const meets = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

function boxes(selector: string, except: Element): Box[] {
  const out: Box[] = [];
  for (const el of document.querySelectorAll(selector)) {
    if (except.contains(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width && r.height && r.bottom > 0 && r.top < window.innerHeight && (el.checkVisibility?.({ visibilityProperty: true }) ?? true)) out.push([r.left - GAP, r.top - GAP, r.right + GAP, r.bottom + GAP]);
  }
  return out;
}

/** What stays at the edges of the window while the page scrolls: the header above, a bar of buttons at the foot. */
function edges(): [top: number, bottom: number] {
  const bottoms = [...document.querySelectorAll(".site-dock:not([data-off]), .lib-dock")].map((el) => el.getBoundingClientRect()).filter((r) => r.height && r.bottom >= window.innerHeight - 1);
  return [document.querySelector(".site-head")?.getBoundingClientRect().bottom ?? 0, Math.min(window.innerHeight, ...bottoms.map((r) => r.top))];
}

/**
 * The left and top for `el` in the window, from the bottom left up: first where there is nothing at all, then where only
 * text or pictures are. Null when every place covers a control or a heading, or a modal is open.
 */
export function freePlace(el: HTMLElement): [left: number, top: number] | null {
  if (document.querySelector("dialog[open]")) return null;
  const { offsetWidth: w, offsetHeight: h } = el;
  const [top, bottom] = edges();
  const keep = boxes(`${CONTROLS}, ${HEADINGS}`, el);
  const right = document.documentElement.clientWidth - w - GAP;
  for (const taken of [[...keep, ...boxes(REST, el)], keep])
    for (let y = bottom - h - GAP; y >= top + GAP; y -= STEP)
      for (let x = GAP; x <= right; x += STEP) {
        const at: Box = [x, y, x + w, y + h];
        if (!taken.some((b) => meets(at, b))) return [x, y];
      }
  return null;
}

/** Whether `el` lies over a control now: after a change of the page under it. What lies over `el` is not covered by it. */
export function coversControl(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  const own: Box = [r.left, r.top, r.right, r.bottom];
  return boxes(CONTROLS, el).some((b) => {
    const real: Box = [b[0] + GAP, b[1] + GAP, b[2] - GAP, b[3] - GAP];
    if (!meets(own, real)) return false;
    const x = (Math.max(own[0], real[0]) + Math.min(own[2], real[2])) / 2;
    const y = (Math.max(own[1], real[1]) + Math.min(own[3], real[3])) / 2;
    const over = document.elementFromPoint(x, y);
    return over === null || el.contains(over);
  });
}
