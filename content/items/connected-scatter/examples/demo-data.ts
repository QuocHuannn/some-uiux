import type { ScatterAxis, ScatterSeries } from "@/components/ui/some-uiux/connected-scatter/connected-scatter";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** June 2025 to November 2026. */
const LABELS = Array.from({ length: 18 }, (_, i) => `${MONTHS[(i + 5) % 12]} ${2025 + Math.floor((i + 5) / 12)}`);

/** A path between two points with a sideways sweep, so each channel bends its own way. */
function channel(id: string, name: string, from: [number, number], to: [number, number], sweep: [number, number], notes: ScatterSeries["notes"] = []): ScatterSeries {
  const points = LABELS.map((label, i) => {
    const t = i / (LABELS.length - 1);
    const bend = Math.sin(t * Math.PI);
    const wobble = Math.sin(i * 1.3) * 0.012;
    return {
      label,
      x: Math.round(from[0] + (to[0] - from[0]) * t + sweep[0] * bend + from[0] * wobble),
      y: Math.round(from[1] + (to[1] - from[1]) * t + sweep[1] * bend - from[1] * wobble),
    };
  });
  return { id, name, points, notes };
}

/** Invented monthly ad spend and the revenue it brought in for an online shop's three regional stores. */
export const CHANNELS: ScatterSeries[] = [
  channel("de", "Germany", [40_000, 172_000], [66_000, 224_000], [6_000, 18_000], [{ index: 8, text: "Price test", side: "left" }]),
  channel("es", "Spain", [26_000, 70_000], [38_000, 182_000], [-6_000, 30_000], [{ index: 5, text: "New creatives", side: "left" }]),
  channel("nordics", "Nordics", [61_000, 190_000], [48_000, 232_000], [12_000, 40_000], [{ index: 11, text: "Free returns", side: "right" }]),
];

export const X_AXIS: ScatterAxis = { name: "Spend", title: "Monthly ad spend", min: 10_000, max: 90_000, step: 10_000 };
export const Y_AXIS: ScatterAxis = { name: "Revenue", title: "Revenue from ads", min: 50_000, max: 300_000, step: 50_000 };

export const formatTick = (v: number) => (v >= 1000 ? `$${Number((v / 1000).toFixed(1))}k` : `$${v}`);
