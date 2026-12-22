/** Brings a chip to the middle of its swipeable row. Only the row scrolls, never the page; a row that fits stays put. */
export function centreInRow(row: HTMLElement | null, chip: Element | null | undefined) {
  if (!row || !(chip instanceof HTMLElement) || row.scrollWidth <= row.clientWidth) return;
  row.scrollTo({ left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
