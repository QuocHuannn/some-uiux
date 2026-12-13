export type RGB = [number, number, number];

let probe: CanvasRenderingContext2D | null = null;

/** Resolve any CSS colour (hex, names, oklch, `var(--primary)`, `currentColor`) in the context of `el` to RGB. */
export function resolveRgb(el: Element, css: string, fallback: RGB): RGB {
  try {
    const span = document.createElement("span");
    span.style.color = css;
    el.appendChild(span);
    const computed = getComputedStyle(span).color;
    span.remove();
    probe ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!probe) return fallback;
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = "#000";
    probe.fillStyle = computed;
    probe.fillRect(0, 0, 1, 1);
    const d = probe.getImageData(0, 0, 1, 1).data;
    return [d[0] ?? 0, d[1] ?? 0, d[2] ?? 0];
  } catch {
    return fallback;
  }
}

export const mixRgb = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const rgba = (c: RGB, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
