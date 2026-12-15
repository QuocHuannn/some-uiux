/** Revenue and customers by region, country and plan for the treemap examples, with year-over-year growth as the shading measure. */
import type { TreemapNode } from "@/components/ui/some-uiux/treemap/treemap";

type Row = [region: string, country: string, plan: string, revenue: number, customers: number, growth: number];

const ROWS: Row[] = [
  ["Americas", "United States", "Enterprise", 4200, 120, 18],
  ["Americas", "United States", "Team", 2600, 940, 31],
  ["Americas", "United States", "Starter", 900, 3100, 44],
  ["Americas", "Canada", "Enterprise", 720, 22, 9],
  ["Americas", "Canada", "Team", 510, 210, 24],
  ["Americas", "Brazil", "Team", 640, 330, 52],
  ["Americas", "Brazil", "Starter", 310, 1400, 61],
  ["Americas", "Mexico", "Team", 280, 160, 38],
  ["Europe", "Germany", "Enterprise", 1900, 48, 12],
  ["Europe", "Germany", "Team", 1100, 420, 21],
  ["Europe", "United Kingdom", "Enterprise", 1500, 40, 7],
  ["Europe", "United Kingdom", "Team", 980, 380, 15],
  ["Europe", "France", "Team", 760, 300, 19],
  ["Europe", "France", "Starter", 260, 1100, 33],
  ["Europe", "Nordics", "Team", 540, 190, 27],
  ["Europe", "Spain", "Starter", 210, 900, 46],
  ["Asia Pacific", "Japan", "Enterprise", 1300, 30, 22],
  ["Asia Pacific", "Japan", "Team", 620, 240, 35],
  ["Asia Pacific", "India", "Team", 700, 620, 68],
  ["Asia Pacific", "India", "Starter", 380, 2600, 74],
  ["Asia Pacific", "Australia", "Team", 590, 210, 14],
  ["Asia Pacific", "Singapore", "Enterprise", 450, 12, 29],
  ["Middle East and Africa", "United Arab Emirates", "Enterprise", 380, 9, 41],
  ["Middle East and Africa", "South Africa", "Team", 220, 140, 26],
  ["Middle East and Africa", "Nigeria", "Starter", 90, 600, 83],
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** The tree for one measure; ids stay the same across measures so switching morphs every tile. */
export function treeOf(measure: "revenue" | "customers"): TreemapNode {
  const regions = new Map<string, Map<string, TreemapNode[]>>();
  for (const [region, country, plan, revenue, customers, growth] of ROWS) {
    const countries = regions.get(region) ?? new Map<string, TreemapNode[]>();
    regions.set(region, countries);
    const plans = countries.get(country) ?? [];
    countries.set(country, plans);
    plans.push({ id: `${slug(country)}-${slug(plan)}`, label: plan, value: measure === "revenue" ? revenue : customers, color: growth });
  }
  return {
    id: "all",
    label: "All regions",
    children: [...regions].map(([region, countries]) => ({
      id: slug(region),
      label: region,
      children: [...countries].map(([country, plans]) => ({ id: slug(country), label: country, children: plans })),
    })),
  };
}
