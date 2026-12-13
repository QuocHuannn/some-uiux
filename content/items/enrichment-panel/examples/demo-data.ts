import type { EnrichmentField } from "@/components/ui/some-uiux/blocks/crm/enrichment-panel/enrichment-panel";

export const SUBJECT = "Harbor Lane Studio";

/** Resolves after `ms`, rejects with an AbortError as soon as `signal` fires. */
export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException("Aborted", "AbortError"));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });
}

export const FIELDS: EnrichmentField[] = [
  {
    key: "industry",
    label: "Industry",
    current: "Design",
    proposed: "Brand and packaging design",
    source: { label: "harborlane.example.com/about", href: "https://harborlane.example.com/about" },
    confidence: 0.93,
  },
  {
    key: "employees",
    label: "Employees",
    current: "11-50",
    proposed: "51-200",
    source: { label: "harborlane.example.com/careers", href: "https://harborlane.example.com/careers" },
    confidence: 0.74,
    note: "12 open roles on the careers page",
  },
  {
    key: "funding",
    label: "Funding",
    current: "None listed",
    proposed: "Seed, $2.4M, March 2026",
    source: { label: "example.com/news/harbor-lane-seed", href: "https://example.com/news/harbor-lane-seed" },
    confidence: 0.58,
    note: "One article, no filing",
  },
  {
    key: "tech",
    label: "Tools",
    current: "Storefront Pro",
    proposed: "Storefront Pro, Mailbird, Tracklane",
    source: { label: "Page scripts on harborlane.example.com" },
    confidence: 0.86,
  },
  {
    key: "hq",
    label: "Headquarters",
    current: "Lisbon, Portugal",
    proposed: "Lisbon, Portugal",
    source: { label: "harborlane.example.com/contact", href: "https://harborlane.example.com/contact" },
    confidence: 0.97,
  },
  {
    key: "revenue",
    label: "Annual revenue",
    proposed: "$8M to $12M",
    source: { label: "Estimate from team size" },
    confidence: 0.31,
    note: "No source states it",
  },
];
