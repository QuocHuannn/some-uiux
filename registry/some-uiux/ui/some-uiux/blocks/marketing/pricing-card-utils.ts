import type { ReactNode } from "react";

export type CardPattern = "zigzag" | "stripes" | "grid" | "dots";
export type CardLayout = "plain" | "full" | "band" | "frame";
export type CardTone = "plain" | "accent" | "inverted";
export type CardMotion = "hover" | "always" | "none";

export interface CardPrice {
  amount: string | number;
  per?: ReactNode;
  was?: ReactNode;
  note?: ReactNode;
}

export interface CardBillingOption {
  value: string;
  label: ReactNode;
  badge?: ReactNode;
}

export interface CardBilling {
  options: CardBillingOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

/** One price, or one per billing option. */
export function pickPrice(price: CardPrice | Record<string, CardPrice>, billing: string | undefined): CardPrice {
  if ("amount" in price) return price as CardPrice;
  const keyed = price as Record<string, CardPrice>;
  return (billing !== undefined ? keyed[billing] : undefined) ?? Object.values(keyed)[0] ?? { amount: "" };
}

/** "$24" → { prefix: "$", value: 24, decimals: 0, grouped: false, suffix: "" }; "Custom" → null (shown as is). */
export function parseAmount(amount: string | number): { prefix: string; value: number; decimals: number; grouped: boolean; suffix: string } | null {
  if (typeof amount === "number") return { prefix: "", value: amount, decimals: (String(amount).split(".")[1] ?? "").length, grouped: false, suffix: "" };
  const m = /^([^\d]*)(\d[\d,]*(?:\.\d+)?)(.*)$/.exec(amount.trim());
  if (!m) return null;
  const digits = m[2];
  return { prefix: m[1], value: Number(digits.replace(/,/g, "")), decimals: (digits.split(".")[1] ?? "").length, grouped: digits.includes(","), suffix: m[3] };
}

const svg = (w: number, h: number, body: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`)}")`;

/** The pattern tiles: an SVG used as a mask (so the colour follows the theme), its size, and how far one tile drifts. */
export const PATTERNS: Record<CardPattern, { mask: string; w: number; h: number; dx: number; dy: number }> = {
  zigzag: { mask: svg(16, 12, "<path d='M0 9L4 5L8 9L12 5L16 9' fill='none' stroke='black' stroke-width='1.5'/>"), w: 16, h: 12, dx: 16, dy: 0 },
  stripes: { mask: svg(16, 16, "<path d='M-8 8L8 -8M0 16L16 0M8 24L24 8' stroke='black' stroke-width='3.2' fill='none'/>"), w: 16, h: 16, dx: 16, dy: -16 },
  grid: { mask: svg(14, 14, "<path d='M0 .5H14M.5 0V14' stroke='black' stroke-width='1' fill='none'/>"), w: 14, h: 14, dx: 14, dy: 14 },
  dots: { mask: svg(14, 14, "<circle cx='7' cy='7' r='1.6' fill='black'/>"), w: 14, h: 14, dx: 14, dy: 14 },
};
