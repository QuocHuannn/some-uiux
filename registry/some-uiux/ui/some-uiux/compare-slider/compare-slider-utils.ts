// Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/compare-slider.tsx @8385bba;
// step rounding (snapPercent) and the ignored presses on controls from @c3d999f.

export type CompareOrientation = "horizontal" | "vertical";

export function clampPercent(v: number) {
  return Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 50;
}

/**
 * The nearest multiple of `step` (0…100). With a direction it rounds toward where the value came from, so a key press
 * from an off-grid value such as 37.4 lands on the next step (38 going up, 37 going down) instead of 38.4. 100 stays
 * reachable when the step does not divide it.
 */
export function snapPercent(v: number, step: number, direction?: 1 | -1) {
  if (!(step > 0) || !Number.isFinite(v)) return clampPercent(v);
  const count = v / step;
  const n = direction === 1 ? Math.floor(count + 1e-9) : direction === -1 ? Math.ceil(count - 1e-9) : Math.round(count);
  const decimals = (String(step).split(".")[1] ?? "").length;
  const snapped = Number((n * step).toFixed(decimals));
  if (!direction && 100 - v < Math.abs(v - snapped)) return 100;
  return clampPercent(snapped);
}

/**
 * Where the divider goes for a key, or null for keys the slider ignores. The value is the divider's place from the
 * left (horizontal) or the top (vertical), so the arrow that points at a side moves it that way: Left and Up toward 0,
 * Right and Down toward 100. On a horizontal slider Up also moves right (the ARIA "increase" key); PageUp and PageDown
 * take `largeStep`, Shift+arrow too. A vertical slider reports `100 - value` to screen readers (see compareAriaValue), so
 * Up, PageUp and End raise the announced value as the slider pattern expects, and Home lowers it to 0.
 * Steps land on multiples of `step`, wherever a drag left the divider.
 */
export function compareKeyValue(key: string, shift: boolean, v: number, o: { orientation: CompareOrientation; step: number; largeStep: number }) {
  const step = o.step > 0 ? o.step : 1;
  const big = o.largeStep > 0 ? o.largeStep : step * 10;
  const unit = shift ? big : step;
  const vertical = o.orientation === "vertical";
  const by = (delta: number) => snapPercent(v + delta, step, delta > 0 ? 1 : -1);
  switch (key) {
    case "ArrowRight":
      return by(unit);
    case "ArrowLeft":
      return by(-unit);
    case "ArrowDown":
      return by(vertical ? unit : -unit);
    case "ArrowUp":
      return by(vertical ? -unit : unit);
    case "PageDown":
      return by(vertical ? big : -big);
    case "PageUp":
      return by(vertical ? -big : big);
    case "Home":
      return vertical ? 100 : 0;
    case "End":
      return vertical ? 0 : 100;
    default:
      return null;
  }
}

/**
 * Whether a press starts on a control inside one of the layers (a link, a button, a field), which keeps its own click
 * and focus instead of moving the divider.
 */
export function isControlTarget(target: EventTarget | null, frame: Element) {
  if (!(target instanceof Element) || !frame.contains(target)) return false;
  const control = target.closest(CONTROL_SELECTOR);
  return control !== null && control !== frame && frame.contains(control);
}

const CONTROL_SELECTOR = [
  "a[href]",
  "button",
  "input",
  "label",
  "select",
  "summary",
  "textarea",
  "[contenteditable]:not([contenteditable='false'])",
  "[role='button']",
  "[role='checkbox']",
  "[role='link']",
  "[role='menuitem']",
  "[role='switch']",
  "[role='tab']",
].join(",");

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
