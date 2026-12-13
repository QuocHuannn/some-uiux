import { FunnelChart, type FunnelStep } from "@/components/ui/some-uiux/blocks/analytics/funnel-chart";

export const title = "One line per step";

const PIPELINE: FunnelStep[] = [
  { label: "New", n: 72 },
  { label: "Qualified", n: 44 },
  { label: "Demo booked", n: 27 },
  { label: "Proposal", n: 17 },
  { label: "Won", n: 11 },
];

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-[640px] p-3 sm:p-4">
      <div className="rounded-2xl border border-border bg-card px-5 py-4 shadow-xs">
        <h3 className="mb-3 text-[14px] font-semibold tracking-tight">Pipeline this quarter</h3>
        <FunnelChart steps={PIPELINE} layout="row" note="step" unit="leads" />
      </div>
    </div>
  );
}
