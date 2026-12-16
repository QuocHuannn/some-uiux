import type { ScatterAxis, ScatterSeries } from "@/components/ui/some-uiux/connected-scatter/connected-scatter";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** January 2025 to June 2026. */
const LABELS = Array.from({ length: 18 }, (_, i) => `${MONTHS[i % 12]} ${2025 + Math.floor(i / 12)}`);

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

/** Invented unit economics for a subscription product's three acquisition channels. */
export const CHANNELS: ScatterSeries[] = [
  channel("search", "Search ads", [520, 2650], [1090, 3250], [140, -220], [{ index: 9, text: "Bid prices up", side: "left" }]),
  channel("referrals", "Referrals", [430, 2050], [330, 3950], [-120, 300], [{ index: 6, text: "Two-sided reward", side: "left" }]),
  channel("events", "Field events", [1240, 2800], [760, 3700], [260, 500], [{ index: 12, text: "Annual plans", side: "right" }]),
];

export const X_AXIS: ScatterAxis = { name: "CAC", title: "Customer acquisition cost", min: 200, max: 1600, step: 200 };
export const Y_AXIS: ScatterAxis = { name: "LTV", title: "12-month lifetime value", min: 1500, max: 4500, step: 500 };

export const formatTick = (v: number) => (v >= 1000 ? `$${Number((v / 1000).toFixed(1))}k` : `$${v}`);
