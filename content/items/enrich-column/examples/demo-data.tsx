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
  { id: "a1", name: "Kestrel Board Mills", detail: "kestrelboard.test", fact: { value: "FSC, ISO 14001 · 3 weeks from proof", source: "Certificate register" } },
  { id: "a2", name: "Paperleaf Converting", detail: "paperleaf.test", fact: { value: "FSC · 10 working days", source: "Trade catalogue" } },
  { id: "a3", name: "Oakum Fibre Works", detail: "oakumfibre.test", fact: { value: "", source: "", flaky: "The supplier site blocked the reader" } },
  { id: "a4", name: "Lindqvist Corrugated", detail: "lindqvist.test", fact: { value: "PEFC, B Corp · 5 weeks, 2 in peak season", source: "Sustainability report" } },
  { id: "a5", name: "Sunbank Moulded Pulp", detail: "sunbankpulp.test", fact: { value: "Home compostable (TÜV) · 6 weeks", source: "Product sheet" } },
  { id: "a6", name: "Harrow & Daughters", detail: "harrowdaughters.test", fact: { value: "No certificates listed · 8 days", source: "Quote request page" } },
  { id: "a7", name: "Calder Print Pack", detail: "calderpack.test", fact: { value: "FSC, ISO 9001 · 4 weeks", source: "Trade fair listing" } },
].map((r, i) => ({ ...r, logo: <Glyph n={i} /> }));

const EXTRA_NAMES = ["Consolidated Folding Carton and Rigid Box Manufacturers Cooperative of the Upper Valley", "Larkspur Tubes", "Corbel Labels", "Pinemarsh Paper", "Saltwind Sacks", "Umbra Foils", "Kettle & Co", "Vantage Liners", "Orchard Wraps", "Basalt Boxes", "Wren Mailers", "Juniper Inks", "Cobalt Crates", "Meridian Glass", "Fathom Films", "Granite Pallets", "Rookery Bags", "Sable Tape", "Tallow Wax Paper", "Ironbark Cases", "Glasshouse Jars", "Halberd Seals", "Ember Cups", "Quarry Lane Tins", "Driftwood Trays", "Lumen Sleeves", "Otter Cushioning", "Pepper Mill Pouches", "Cinder Cans", "Bramble Twine", "Aster Cartons", "Hollow Pine Crates", "Signal Peak Labels", "Tern Envelopes"];

const CERTS = ["FSC", "PEFC", "FSC, ISO 14001", "ISO 9001"];

/** Forty rows for the many-rows case, one with a very long name. Every fifth one fails once. */
export const MANY: (EnrichColumnRow & { fact: Fact })[] = [
  ...ACCOUNTS.filter((r) => r.fact.value).slice(0, 6),
  ...EXTRA_NAMES.map((name, i) => ({
    id: `m${i}`,
    name,
    detail: `${name.toLowerCase().replace(/[^a-z]+/g, "")}.test`,
    logo: <Glyph n={i} />,
    fact: { value: `${CERTS[i % 4]} · ${(i * 3) % 7 + 2} weeks`, source: i % 2 ? "Trade catalogue" : "Product sheet", flaky: i % 5 === 3 ? "Rate limited by the search provider" : undefined },
  })),
];

const STEPS = ["Looking up", "Reading", "Cross-checking"];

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
    if (!data.value) return { value: "FSC, PEFC · 7 weeks, minimum order 5,000", source: { label: "Distributor listing", href: "https://example.com/distributor" } };
    return { value: data.value, source: { label: data.source, href: `https://example.com/${row.id}` } };
  };
}
