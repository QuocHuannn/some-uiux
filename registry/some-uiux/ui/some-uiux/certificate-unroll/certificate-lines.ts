// The engraved lines of Certificate Unroll: closed and running guilloche bands, as SVG path data. No React.

const f = (n: number) => n.toFixed(1);

/**
 * A straight guilloche band `length` long: `strands` sine waves of the same pitch, each a step later than the last,
 * around the axis y = 0. The wave count is rounded so both ends meet the corners at the same phase.
 */
export function bandPaths(length: number, { amp = 6, pitch = 22, strands = 4 }: { amp?: number; pitch?: number; strands?: number } = {}): string[] {
  const waves = Math.max(2, Math.round(length / pitch));
  const steps = waves * 10;
  return Array.from({ length: strands }, (_, s) => {
    const phase = (s / strands) * Math.PI;
    let d = "";
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      d += `${i ? "L" : "M"}${f(t * length)} ${f(Math.sin(t * waves * 2 * Math.PI + phase) * amp)}`;
    }
    return d;
  });
}

/** A rosette: `strands` closed waves round a circle, turned against each other. `petals` waves fit the circle. */
export function rosettePaths({ radius, amp, petals, strands }: { radius: number; amp: number; petals: number; strands: number }): string[] {
  const steps = petals * 16;
  return Array.from({ length: strands }, (_, s) => {
    const phase = (s / strands) * 2 * Math.PI;
    let d = "";
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * 2 * Math.PI;
      const r = radius + Math.sin(a * petals + phase) * amp;
      d += `${i ? "L" : "M"}${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)}`;
    }
    return `${d}Z`;
  });
}
