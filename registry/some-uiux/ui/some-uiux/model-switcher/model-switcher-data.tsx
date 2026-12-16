/** Types, thinking levels and the invented sample catalog for Model Switcher. */
import type { ReactNode } from "react";

export type ThinkingLevel = "low" | "medium" | "high" | "xhigh" | "max";

export const THINKING_ORDER: ThinkingLevel[] = ["low", "medium", "high", "xhigh", "max"];

export const THINKING: Record<ThinkingLevel, { label: string; note: string }> = {
  low: { label: "Low", note: "Fast replies, light reasoning" },
  medium: { label: "Medium", note: "A good default for most work" },
  high: { label: "High", note: "Works through harder problems" },
  xhigh: { label: "Very high", note: "Extra passes on tricky tasks" },
  max: { label: "Maximum", note: "Takes as long as it needs" },
};

export interface SwitcherModel {
  /** The API id reported by onValueChange. */
  id: string;
  name: string;
  /** Provider id; groups the model under Other models and lends its mark. */
  provider: string;
  /** A few words under the name in the menu. */
  blurb?: string;
  /** One or two sentences for the summary below the pill. */
  description?: string;
  /** Context window in tokens. */
  context?: number;
  /** Dollars per million tokens. */
  price?: { input: number; output: number };
  /** Short label after the name, such as "New". */
  tag?: string;
  /** Thinking levels the model accepts and the one it starts on. Leave out for models without reasoning. */
  thinking?: { levels: ThinkingLevel[]; default: ThinkingLevel };
  mark?: ReactNode;
}

export interface SwitcherProvider {
  id: string;
  name: string;
  mark?: ReactNode;
}

/** The accepted level closest to `level`; ties go to the lighter one. */
export function snapThinking(level: ThinkingLevel | undefined, model: SwitcherModel | undefined): ThinkingLevel | undefined {
  const t = model?.thinking;
  if (!t || !t.levels.length) return undefined;
  if (!level) return t.default;
  if (t.levels.includes(level)) return level;
  const at = THINKING_ORDER.indexOf(level);
  return [...t.levels].sort((a, b) => Math.abs(THINKING_ORDER.indexOf(a) - at) - Math.abs(THINKING_ORDER.indexOf(b) - at) || THINKING_ORDER.indexOf(a) - THINKING_ORDER.indexOf(b))[0];
}

/** 1M, 256K, 32K. */
export function formatTokens(n?: number): string {
  if (!n) return "Not listed";
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(n % 1_000_000 ? 1 : 0)}M`;
  return `${Math.round(n / 1000)}K`;
}

export const formatPrice = (n?: number) => (n === undefined ? "Not listed" : `$${n.toFixed(2)}`);

function Mark({ shape }: { shape: "dot" | "ring" | "kite" | "hex" | "wave" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {shape === "dot" && <path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z" />}
      {shape === "ring" && <path fillRule="evenodd" d="M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zm0 4.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z" />}
      {shape === "kite" && <path d="M12 2.5l7 9.5-7 9.5-7-9.5z" />}
      {shape === "hex" && <path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z" />}
      {shape === "wave" && <path d="M3 9c3-3 6 3 9 0s6 3 9 0v3c-3 3-6-3-9 0s-6-3-9 0zm0 6c3-3 6 3 9 0s6 3 9 0v3c-3 3-6-3-9 0s-6-3-9 0z" />}
    </svg>
  );
}

export const SAMPLE_PROVIDERS: SwitcherProvider[] = [
  { id: "northwind", name: "Northwind Labs", mark: <span className="text-primary"><Mark shape="dot" /></span> },
  { id: "atlas", name: "Atlas Systems", mark: <span className="text-foreground"><Mark shape="ring" /></span> },
  { id: "kestrel", name: "Kestrel", mark: <span className="text-(--chart-3)"><Mark shape="kite" /></span> },
  { id: "corvid", name: "Corvid", mark: <span className="text-(--chart-1)"><Mark shape="hex" /></span> },
  { id: "tidewater", name: "Tidewater", mark: <span className="text-(--chart-4)"><Mark shape="wave" /></span> },
];

const FULL: ThinkingLevel[] = ["low", "medium", "high", "xhigh", "max"];

export const SAMPLE_MODELS: SwitcherModel[] = [
  { id: "lumen-4-pro", name: "Lumen 4 Pro", provider: "northwind", blurb: "Deep work and long agent runs", description: "Lumen's top tier: slower and pricier, but it keeps a plan straight across very large codebases and long documents.", context: 1_200_000, price: { input: 6, output: 30 }, thinking: { levels: FULL, default: "medium" } },
  { id: "lumen-4", name: "Lumen 4", provider: "northwind", blurb: "Everyday coding and writing", description: "A balanced model for daily coding, drafting and analysis, at a fifth of the Pro price.", context: 1_000_000, price: { input: 1.2, output: 6 }, thinking: { levels: ["low", "medium", "high"], default: "medium" } },
  { id: "atlas-prime-3", name: "Atlas Prime 3", provider: "atlas", blurb: "Images, audio and huge files", description: "Reads images, audio and very long documents in one pass; strong for support and research assistants.", context: 2_000_000, price: { input: 2.5, output: 12 }, tag: "New", thinking: { levels: ["low", "medium", "high"], default: "low" } },
  { id: "kestrel-k2-max", name: "Kestrel K2 Max", provider: "kestrel", blurb: "Careful reasoning, low price", description: "Text only, with a smaller window, but reasons well for its price; good for math and planning.", context: 256_000, price: { input: 0.9, output: 3.6 }, thinking: { levels: ["medium", "high", "max"], default: "high" } },
  { id: "lumen-4-mini", name: "Lumen 4 Mini", provider: "northwind", blurb: "Quick and cheap", description: "The fastest Lumen model, for autocomplete, tagging and short replies at volume.", context: 400_000, price: { input: 0.25, output: 1.25 } },
  { id: "atlas-lite-3", name: "Atlas Lite 3", provider: "atlas", blurb: "Low latency voice", description: "Tuned for spoken conversations and quick lookups where every millisecond counts.", context: 512_000, price: { input: 0.4, output: 1.6 } },
  { id: "kestrel-k2", name: "Kestrel K2", provider: "kestrel", blurb: "Small and steady", description: "A compact reasoning model that runs on modest hardware and still follows long instructions.", context: 128_000, price: { input: 0.3, output: 1.2 }, thinking: { levels: ["low", "medium"], default: "low" } },
  { id: "corvid-r1", name: "Corvid R1", provider: "corvid", blurb: "Open weights reasoning", description: "An open-weights model you can host yourself; the price here is a typical hosted rate.", context: 160_000, price: { input: 0.55, output: 2.2 }, thinking: { levels: ["low", "medium", "high", "xhigh"], default: "medium" } },
  { id: "corvid-r1-mini", name: "Corvid R1 Mini", provider: "corvid", blurb: "Open weights, laptop sized", description: "Runs on a laptop for private drafts and offline work.", context: 64_000, price: { input: 0.1, output: 0.4 } },
  { id: "tide-7", name: "Tide 7", provider: "tidewater", blurb: "Translation in 90 languages", description: "Built for translation and localization, with glossaries and tone control.", context: 200_000, price: { input: 0.8, output: 3.2 }, tag: "Beta" },
];

export const SAMPLE_FEATURED = ["lumen-4-pro", "lumen-4", "atlas-prime-3", "kestrel-k2-max"];
