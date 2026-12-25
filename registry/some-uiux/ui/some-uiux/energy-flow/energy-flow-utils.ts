/* Where the power goes: every kW that comes in is accounted for on the way out. No React. */

export interface EnergyReading {
  /** Minutes since midnight on the home's clock, at the end of the interval this reading covers. */
  at: number;
  /** kW from the panels. */
  solar: number;
  /** kW the home uses. */
  home: number;
  /** kW into the battery, negative while it gives power back. Leave out without a battery. */
  battery?: number;
  /** How full the battery is, 0 to 100. */
  charge?: number;
}

export type EnergyNode = "solar" | "battery" | "grid" | "home";
export type EnergyLink = "solar-home" | "solar-battery" | "solar-grid" | "battery-home" | "battery-grid" | "grid-home" | "grid-battery";
export type EnergyFlows = Record<EnergyLink, number>;

export const LINKS: { id: EnergyLink; from: EnergyNode; to: EnergyNode }[] = (["solar-home", "solar-battery", "solar-grid", "battery-home", "battery-grid", "grid-home", "grid-battery"] as const).map((id) => {
  const [from, to] = id.split("-") as [EnergyNode, EnergyNode];
  return { id, from, to };
});

const pos = (n: number | undefined) => Math.max(0, n ?? 0);

/** Power bought (positive) or sold (negative): what the home and the battery take that the panels do not give. */
export const gridPower = (r: EnergyReading) => pos(r.home) + (r.battery ?? 0) - pos(r.solar);

/**
 * Splits one reading into links. The home is served first, from the panels, then the battery, then the grid. What the
 * panels have left goes into the battery and then to the grid. Sums per node match the reading exactly.
 */
export function flowsOf(r: EnergyReading): EnergyFlows {
  const grid = gridPower(r);
  const from = { solar: pos(r.solar), battery: pos(-(r.battery ?? 0)), grid: pos(grid) };
  const into = { home: pos(r.home), battery: pos(r.battery), grid: pos(-grid) };
  const flows = Object.fromEntries(LINKS.map((l) => [l.id, 0])) as EnergyFlows;
  for (const to of ["home", "battery", "grid"] as const)
    for (const source of ["solar", "battery", "grid"] as const) {
      if (source === to) continue;
      const kw = Math.min(from[source], into[to]);
      flows[`${source}-${to}` as EnergyLink] = kw;
      from[source] -= kw;
      into[to] -= kw;
    }
  return flows;
}

/** kWh over each link for all the readings together. */
export function energyOf(readings: readonly EnergyReading[]): EnergyFlows {
  const sum = Object.fromEntries(LINKS.map((l) => [l.id, 0])) as EnergyFlows;
  readings.forEach((r, i) => {
    // The first reading is taken to cover as much as the second, but the day does not start before midnight.
    const before = readings[i - 1]?.at ?? Math.max(0, r.at - ((readings[1]?.at ?? r.at) - r.at));
    const hours = Math.max(0, r.at - before) / 60;
    const f = flowsOf(r);
    for (const l of LINKS) sum[l.id] += f[l.id] * hours;
  });
  return sum;
}

/** What a node gives and what it takes. */
export const outOf = (f: EnergyFlows, node: EnergyNode) => LINKS.reduce((n, l) => n + (l.from === node ? f[l.id] : 0), 0);
export const inTo = (f: EnergyFlows, node: EnergyNode) => LINKS.reduce((n, l) => n + (l.to === node ? f[l.id] : 0), 0);

/** Rounds to one decimal so that the parts still add up to their rounded total. */
export function tenths(parts: readonly number[]): { parts: number[]; total: number } {
  const total = Math.round(parts.reduce((a, b) => a + b, 0) * 10);
  const floors = parts.map((p) => Math.floor(p * 10 + 1e-9));
  let rest = total - floors.reduce((a, b) => a + b, 0);
  const order = parts.map((p, i) => ({ i, r: p * 10 - floors[i]! })).sort((a, b) => b.r - a.r);
  for (const { i } of order) {
    if (rest <= 0) break;
    floors[i]!++;
    rest--;
  }
  return { parts: floors.map((n) => n / 10), total: total / 10 };
}

/** Every link to a tenth, rounded together, so all sums made from them agree and nothing flows that the readings do not have. */
export function roundedFlows(f: EnergyFlows): EnergyFlows {
  const { parts } = tenths(LINKS.map((l) => f[l.id]));
  return Object.fromEntries(LINKS.map((l, i) => [l.id, parts[i]!])) as EnergyFlows;
}

/** Whole percents of the total that add up to 100, or all 0 when there is nothing. */
export function shares(parts: readonly number[]): number[] {
  const sum = parts.reduce((a, b) => a + b, 0);
  if (sum <= 0) return parts.map(() => 0);
  return tenths(parts.map((p) => (p / sum) * 10)).parts.map((n) => Math.round(n * 10));
}
