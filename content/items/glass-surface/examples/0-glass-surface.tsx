"use client";

import { useState } from "react";
import { GlassSurface, type GlassMaterial } from "@/components/ui/some-uiux/glass-surface/glass-surface";
import { Switch } from "@/components/ui/some-uiux/switch";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Glass Surface";
export const flush = true;

type Backdrop = "photo" | "colour" | "content";
const TINTS = { none: undefined, primary: "primary", "chart-2": "chart-2" } as const;

const STATS = [
  { label: "Cases", value: "1,240" },
  { label: "Passed", value: "96.8%" },
  { label: "Cost", value: "$4.12" },
];

/** A grid of run cards behind the glass, to show text and edges softening through it. */
function ContentBackdrop() {
  const rows = ["support-triage", "invoice-extract", "lead-enrich", "code-review", "doc-qa", "churn-signal", "ticket-route", "faq-answer", "sql-agent"];
  return (
    <div aria-hidden="true" className="absolute inset-0 grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 sm:p-6">
      {rows.map((r, i) => (
        <div key={r} className="rounded-xl border bg-card p-3 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full" style={{ background: `var(--chart-${(i % 5) + 1})` }} />
            <span className="truncate font-mono text-[12px]">{r}</span>
          </div>
          <div className="mt-3 h-1.5 rounded-full bg-muted">
            <div className="h-full rounded-full" style={{ width: `${40 + ((i * 17) % 55)}%`, background: `var(--chart-${(i % 5) + 1})` }} />
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">{(i * 37) % 90 + 8} runs today</div>
        </div>
      ))}
    </div>
  );
}

export default function GlassSurfaceExample() {
  const [material, setMaterial] = useState<GlassMaterial>("regular");
  const [tint, setTint] = useState<keyof typeof TINTS>("none");
  const [backdrop, setBackdrop] = useState<Backdrop>("photo");
  const [translucent, setTranslucent] = useState(true);

  return (
    <>
      <div className="relative isolate grid min-h-[24rem] place-items-center overflow-hidden px-4 py-12 sm:min-h-[26rem]">
        {backdrop === "photo" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/demo/workspace/harbour-morning.webp" alt="" className="absolute inset-0 -z-10 size-full object-cover" />
        )}
        {backdrop === "colour" && (
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10"
            style={{
              background:
                "radial-gradient(40% 55% at 22% 30%, var(--chart-1), transparent 70%), radial-gradient(38% 50% at 78% 70%, var(--chart-2), transparent 70%), radial-gradient(30% 40% at 60% 20%, var(--chart-4), transparent 70%), var(--muted)",
            }}
          />
        )}
        {backdrop === "content" && (
          <div className="absolute inset-0 -z-10 bg-muted/40">
            <ContentBackdrop />
          </div>
        )}

        <GlassSurface material={material} tint={TINTS[tint]} translucent={translucent} className="w-full max-w-[22rem] p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h3 className="text-[15px] font-semibold tracking-tight">Nightly eval</h3>
              <p className="mt-1 text-[13px] text-muted-foreground">support-triage · run #318</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-current/15 px-2 py-0.5 text-[12px] font-medium text-foreground">
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="m3.5 8.5 3 3 6-7" />
              </svg>
              Passed
            </span>
          </div>
          <dl className="mt-5 grid grid-cols-3 gap-3">
            {STATS.map((s) => (
              <div key={s.label}>
                <dt className="text-[12px] text-muted-foreground">{s.label}</dt>
                <dd className="mt-0.5 text-[18px] font-semibold tabular-nums tracking-tight">{s.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-foreground/10 pt-4">
            <div className="min-w-0">
              <p className="text-[13px] font-medium">Translucent</p>
              <p className="text-[12px] text-muted-foreground">{translucent ? "The backdrop shows through, blurred." : "Solid, in the same tint."}</p>
            </div>
            <Switch checked={translucent} onCheckedChange={setTranslucent} aria-label="Translucent" />
          </div>
        </GlassSurface>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Material">
            <SegmentedControl
              aria-label="Material"
              size="sm"
              value={material}
              onValueChange={(v) => setMaterial(v as GlassMaterial)}
              options={[
                { value: "thin", label: "Thin" },
                { value: "regular", label: "Regular" },
                { value: "thick", label: "Thick" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Tint">
            <SegmentedControl
              aria-label="Tint"
              size="sm"
              value={tint}
              onValueChange={(v) => setTint(v as keyof typeof TINTS)}
              options={[
                { value: "none", label: "None" },
                { value: "primary", label: "Primary" },
                { value: "chart-2", label: "Chart 2" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Backdrop">
            <SegmentedControl
              aria-label="Backdrop"
              size="sm"
              value={backdrop}
              onValueChange={(v) => setBackdrop(v as Backdrop)}
              options={[
                { value: "photo", label: "Photo" },
                { value: "colour", label: "Colour" },
                { value: "content", label: "Content" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
