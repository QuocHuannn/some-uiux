// Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/compare-slider.tsx @8385bba.

export type CompareOrientation = "horizontal" | "vertical";

export function clampPercent(v: number) {
  return Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 50;
}

/**
 * Where the divider goes for a key, or null for keys the slider ignores. The value is the divider's place from the
 * left (horizontal) or the top (vertical), so the arrow that points at a side moves it that way: Left and Up toward 0,
 * Right and Down toward 100. On a horizontal slider Up also moves right (the ARIA "increase" key); PageUp and PageDown
 * take `largeStep`, Shift+arrow too. A vertical slider reports `100 - value` to screen readers (see compareAriaValue), so
 * Up, PageUp and End raise the announced value as the slider pattern expects, and Home lowers it to 0.
 */
export function compareKeyValue(key: string, shift: boolean, v: number, o: { orientation: CompareOrientation; step: number; largeStep: number }) {
  const big = o.largeStep;
  const unit = shift ? big : o.step;
  const vertical = o.orientation === "vertical";
  switch (key) {
    case "ArrowRight":
      return clampPercent(v + unit);
    case "ArrowLeft":
      return clampPercent(v - unit);
    case "ArrowDown":
      return clampPercent(vertical ? v + unit : v - unit);
    case "ArrowUp":
      return clampPercent(vertical ? v - unit : v + unit);
    case "PageDown":
      return clampPercent(vertical ? v + big : v - big);
    case "PageUp":
      return clampPercent(vertical ? v - big : v + big);
    case "Home":
      return vertical ? 100 : 0;
    case "End":
      return vertical ? 0 : 100;
    default:
      return null;
  }
}

/** The value screen readers hear: the divider's place from the left, or from the bottom when vertical, so Up increases it. */
export function compareAriaValue(v: number, orientation: CompareOrientation) {
  return Math.round(orientation === "vertical" ? 100 - v : v);
}

/** The divider's place for a pointer, 0…100 across the frame's rectangle. */
export function percentAt(clientX: number, clientY: number, rect: { left: number; top: number; width: number; height: number }, orientation: CompareOrientation) {
  const vertical = orientation === "vertical";
  const size = vertical ? rect.height : rect.width;
  if (!(size > 0)) return 50;
  return clampPercent(((vertical ? clientY - rect.top : clientX - rect.left) / size) * 100);
}

/** What a screen reader hears: how much of each side shows, "Before 40%, After 60%". */
export function compareValueText(v: number, beforeName: string, afterName: string) {
  const a = Math.round(clampPercent(v));
  return `${beforeName} ${a}%, ${afterName} ${100 - a}%`;
}
