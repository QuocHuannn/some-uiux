import { GrainTexture } from "@/components/ui/some-uiux/grain-texture/grain-texture";

/**
 * The air a homepage section sits in: soft colour meshes in the accent family, a glow seam along the top edge
 * where it meets the section above, and an optional fine grain. Painted once (no animation: the motion lives in
 * the content), behind the content and out of the pointer's way. Put it first inside a `relative isolate` section.
 * `seam={false}` drops the hairline and glow for a section that continues the one above it.
 */
export type AtmosphereTone = "aurora" | "mesh" | "dusk" | "plain";

const ACCENT = "var(--su-accent,#7c6cff)";
const mix = (color: string, pct: number) => `color-mix(in oklab, ${color} ${pct}%, transparent)`;

const MESH: Record<AtmosphereTone, (side: "start" | "end") => string> = {
  aurora: (s) => {
    const a = s === "start" ? "12%" : "88%";
    const b = s === "start" ? "82%" : "18%";
    return [
      `radial-gradient(42% 46% at ${a} 18%, ${mix(ACCENT, 16)}, transparent 70%)`,
      `radial-gradient(36% 40% at ${b} 62%, ${mix("var(--chart-1)", 12)}, transparent 72%)`,
      `radial-gradient(30% 32% at 50% 100%, ${mix("var(--chart-3)", 9)}, transparent 70%)`,
    ].join(",");
  },
  mesh: (s) => {
    const a = s === "start" ? "0%" : "100%";
    return [`radial-gradient(48% 60% at ${a} 30%, ${mix(ACCENT, 12)}, transparent 70%)`, `radial-gradient(40% 50% at 50% 110%, ${mix("var(--chart-3)", 9)}, transparent 70%)`].join(",");
  },
  dusk: () =>
    [
      `radial-gradient(60% 55% at 50% 0%, ${mix(ACCENT, 20)}, transparent 70%)`,
      `radial-gradient(40% 50% at 8% 90%, ${mix("var(--chart-1)", 13)}, transparent 70%)`,
      `radial-gradient(40% 50% at 92% 85%, ${mix("var(--chart-4)", 12)}, transparent 70%)`,
    ].join(","),
  plain: () => "none",
};

export function Atmosphere({ tone = "mesh", side = "start", grain = false, seam = true }: { tone?: AtmosphereTone; side?: "start" | "end"; grain?: boolean; seam?: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0" style={{ backgroundImage: MESH[tone](side) }} />
      {seam && (
        <>
          <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,var(--foreground)_10%,transparent)_20%,color-mix(in_oklab,var(--su-accent,#7c6cff)_55%,transparent)_50%,color-mix(in_oklab,var(--foreground)_10%,transparent)_80%,transparent)]" />
          <div className="absolute top-0 left-1/2 h-24 w-[min(56rem,90%)] -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--su-accent,#7c6cff)_14%,transparent),transparent)]" />
        </>
      )}
      {grain && <GrainTexture grain="fine" intensity={0.5} className="absolute! inset-0 bg-transparent!" />}
    </div>
  );
}
