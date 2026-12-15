import type { EnrichColumnContext, EnrichColumnRow } from "@/components/ui/some-uiux/enrich-column/enrich-column";

/** Neutral geometric logos for the invented companies; they follow the text colour. */
function Glyph({ n }: { n: number }) {
  const shapes = [
    <circle key="c" cx="8" cy="8" r="6" />,
    <path key="t" d="M8 2l6 11H2z" />,
    <rect key="s" x="2.5" y="2.5" width="11" height="11" rx="2.5" />,
    <path key="d" d="M8 1.5l6.5 6.5L8 14.5 1.5 8z" />,
    <path key="h" d="M2 3h5v10H2zM9 3h5v10H9z" />,
    <path key="r" fillRule="evenodd" d="M8 2a6 6 0 1 1 0 12A6 6 0 0 1 8 2zm0 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />,
    <path key="p" d="M3 13V3h5.5a3.5 3.5 0 0 1 0 7H6v3z" />,
  ];
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      {shapes[n % shapes.length]}
    </svg>
  );
}

interface Fact {
  value: string;
  source: string;
  /** Fails on the first try with this reason; succeeds on retry. */
  flaky?: string;
}

export const ACCOUNTS: (EnrichColumnRow & { fact: Fact })[] = [
  { id: "a1", name: "Halcyon Freight", detail: "halcyonfreight.test", fact: { value: "240 people · Series B, $38M (Mar 2026)", source: "Press release" } },
  { id: "a2", name: "Mossgrove Bio", detail: "mossgrove.test", fact: { value: "95 people · Seed extension, $9M (Jan 2026)", source: "Company blog" } },
  { id: "a3", name: "Quillstone", detail: "quillstone.test", fact: { value: "1,350 people · Series E, $210M (Aug 2025)", source: "Funding announcement" } },
  { id: "a4", name: "Tidewell Energy", detail: "tidewell.test", fact: { value: "610 people · Series C, $120M (Nov 2025)", source: "Careers page" } },
  { id: "a5", name: "Brightloom Health", detail: "brightloom.test", fact: { value: "3,900 people · Listed since Feb 2025", source: "Annual report" } },
  { id: "a6", name: "Ferro & Pike", detail: "ferropike.test", fact: { value: "48 people · Bootstrapped, no rounds found", source: "Founder interview" } },
  { id: "a7", name: "Northgate Robotics", detail: "northgate.test", fact: { value: "", source: "", flaky: "No dated source found" } },
].map((r, i) => ({ ...r, logo: <Glyph n={i} /> }));

const EXTRA_NAMES = ["Consolidated Intermodal Freight and Warehousing Cooperative of the Upper Valley", "Larkspur Labs", "Corbel Analytics", "Pinemarsh", "Saltwind Cargo", "Umbra Optics", "Kettle & Co", "Vantage Loom", "Orchard Pay", "Basalt Systems", "Wren Mobility", "Juniper Ledger", "Cobalt Harbor", "Meridian Kilns", "Fathom Audio", "Granite Hollow", "Rookery Health", "Sable Maps", "Tallow Foods", "Ironbark AI", "Glasshouse Studio", "Halberd Security", "Ember Fields", "Quarry Lane", "Driftwood Travel", "Lumen Yard", "Otter Logistics", "Pepper Mill", "Cinder Grid", "Bramble Bank", "Aster Works", "Hollow Pine", "Signal Peak", "Tern Robotics"];

/** Forty rows for the many-rows case, one with a very long name. Every fifth one fails once. */
export const MANY: (EnrichColumnRow & { fact: Fact })[] = [
  ...ACCOUNTS.slice(0, 6),
  ...EXTRA_NAMES.map((name, i) => ({
    id: `m${i}`,
    name,
    detail: `${name.toLowerCase().replace(/[^a-z]+/g, "")}.test`,
    logo: <Glyph n={i} />,
    fact: { value: `${(i * 37) % 900 + 20} people · Series ${"ABCD"[i % 4]}, $${(i * 7) % 90 + 6}M (${["Feb", "May", "Sep", "Dec"][i % 4]} 2025)`, source: i % 2 ? "Press release" : "Company blog", flaky: i % 5 === 3 ? "Rate limited by the search provider" : undefined },
  })),
];

const STEPS = ["Searching the web", "Reading", "Checking dates"];

/**
 * A stand-in for a real lookup: a few activity steps with a small, steady jitter per row, honouring the signal.
 * `failRate` (0 to 1) makes that share of first attempts fail; rows marked flaky fail on the first try.
 */
export function simulateEnrich(rows: (EnrichColumnRow & { fact: Fact })[], failRate = 0) {
  return async (row: EnrichColumnRow, { signal, attempt, setActivity }: EnrichColumnContext) => {
    const data = rows.find((r) => r.id === row.id)?.fact;
    const seed = [...row.id].reduce((n, c) => n + c.charCodeAt(0), 0);
    const pause = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        const t = setTimeout(resolve, ms);
        signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
      });
    for (const [i, step] of STEPS.entries()) {
      setActivity(i === 1 ? `${step} ${row.detail ?? row.name}` : `${step} for ${row.name}`);
      await pause(260 + ((seed * (i + 3)) % 5) * 90);
    }
    if (!data) throw new Error("Row not found");
    if (attempt === 1 && (data.flaky || (seed % 10) / 10 < failRate)) throw new Error(data.flaky ?? "The page timed out");
    if (!data.value) return { value: "2,050 people · Series D, $140M (Oct 2025)", source: { label: "Regional news", href: "https://example.com/news" } };
    return { value: data.value, source: { label: data.source, href: `https://example.com/${row.id}` } };
  };
}
