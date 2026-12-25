import type { EnergyReading } from "@/components/ui/some-uiux/energy-flow/energy-flow";

export interface Household {
  /** Best the panels do today, kW. */
  panels: number;
  /** Sunrise and sunset, in hours. */
  sun: [number, number];
  /** 0 (clear) to 1 (heavy cloud). */
  cloud: number;
  /** kW used at each hour of the day. */
  use: number[];
  /** kWh the battery holds, the most it takes or gives in kW, and how full it is at midnight in percent. */
  battery?: { size: number; power: number; start: number };
  /** Hours when the battery fills from the grid because power is cheap. */
  cheap?: [number, number];
}

/** A day of quarter-hour readings up to `until` (hours), worked out from the household, so the figures belong together. */
export function dayOf({ panels, sun, cloud, use, battery, cheap }: Household, until: number): EnergyReading[] {
  let stored = battery ? (battery.size * battery.start) / 100 : 0;
  return Array.from({ length: until * 4 }, (_, i) => {
    const at = (i + 1) * 15;
    const h = at / 60 - 0.125;
    const height = Math.sin((Math.PI * (h - sun[0])) / (sun[1] - sun[0]));
    const passing = 1 - cloud * (0.55 + 0.45 * Math.sin(i * 1.3) * Math.sin(i * 0.37 + 1));
    const solar = h > sun[0] && h < sun[1] ? panels * height ** 1.3 * passing : 0;
    const base = use[Math.floor(h)]! + (use[Math.min(23, Math.floor(h) + 1)]! - use[Math.floor(h)]!) * (h % 1);
    const home = Math.max(0.15, base * (1 + 0.18 * Math.sin(i * 2.1) * Math.sin(i * 0.9)));
    if (!battery) return { at, solar, home };
    const spare = solar - home;
    const night = cheap && h >= cheap[0] && h < cheap[1];
    const wish = night ? battery.power * 0.8 : spare;
    const room = (battery.size - stored) * 4;
    const left = Math.max(0, stored - battery.size * 0.08) * 4;
    const flow = Math.max(-Math.min(battery.power, left), Math.min(battery.power, room, wish));
    stored += flow / 4;
    return { at, solar, home, battery: flow, charge: (stored / battery.size) * 100 };
  });
}
