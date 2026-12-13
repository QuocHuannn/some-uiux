/** Pure parts of Heat Trail: words, shares and shade levels. No React. */

export interface HeatStep {
  id: string;
  label: string;
  /** Its text so far. Append to the last step's text as it streams. */
  text: string;
  /** ms spent on it. */
  ms: number;
  /** Tokens written; about four characters each when missing. */
  tokens?: number;
}

export type Measure = "time" | "tokens";

/** Words with their trailing space, so the text joins back unchanged. */
export const words = (text: string): string[] => text.match(/\S+\s*|\s+/g) ?? [];

export const stepValue = (s: HeatStep, measure: Measure) => (measure === "time" ? s.ms : (s.tokens ?? Math.ceil(s.text.length / 4)));

/** 0 for nothing, then 1 to 4 against the biggest step. */
export function level(value: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (value <= 0 || max <= 0) return 0;
  const r = value / max;
  return r < 0.3 ? 1 : r < 0.6 ? 2 : r < 0.85 ? 3 : 4;
}

export const duration = (ms: number) => (ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`);

/** The keyframes of one word cooling, exp(-t / decay) sampled over three decay constants. */
export function coolingKeyframes(): string {
  const stops = [0, 0.04, 0.1, 0.18, 0.28, 0.4, 0.55, 0.75, 1];
  const body = stops
    .map((p) => {
      const heat = Math.exp(-3 * p);
      const h = p === 1 ? 0 : Math.round(heat * 100);
      const wash = (heat * 16).toFixed(1).replace(/\.0$/, "");
      return `${Math.round(p * 100)}% { color: color-mix(in oklab, var(--su-ht-hot) ${h}%, var(--su-ht-cool)); background-color: color-mix(in oklab, var(--su-ht-hot) ${wash}%, transparent); }`;
    })
    .join("\n  ");
  return `@keyframes su-ht-cool {\n  ${body}\n}`;
}
