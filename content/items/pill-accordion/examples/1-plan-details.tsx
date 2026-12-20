"use client";

import { PillAccordion, type PillAccordionItem } from "@/components/ui/some-uiux/pill-accordion/pill-accordion";

export const title = "Plan details";

const Glyph = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const ITEMS: PillAccordionItem[] = [
  {
    id: "seats",
    label: "Seats",
    icon: <Glyph d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8 0a3 3 0 1 0 0-6M3 19c0-2.8 2.2-5 5-5s5 2.2 5 5m3-5c2.8 0 5 2.2 5 5" />,
    content: (
      <>
        <p>
          <span className="font-medium">Ten seats included.</span> Add more any time at €6 a month each; removed seats are credited on the next invoice.
        </p>
      </>
    ),
  },
  {
    id: "storage",
    label: "Storage",
    icon: <Glyph d="M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3Zm0 0v10c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />,
    content: (
      <p>
        <span className="font-medium">200 GB shared by the team.</span> Files you delete stay in the bin for 30 days and do not count against it.
      </p>
    ),
  },
  {
    id: "support",
    label: "Support",
    icon: <Glyph d="M5 13v-1a7 7 0 0 1 14 0v1M5 13h2v5H5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Zm14 0h-2v5h2a1 1 0 0 0 1-1v-3a1 1 0 0 0-1-1Z" />,
    content: (
      <p>
        <span className="font-medium">Replies within one working day,</span> by email or chat. Outages are posted on the status page within ten minutes.
      </p>
    ),
  },
  {
    id: "export",
    label: "Leaving",
    icon: <Glyph d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" />,
    content: (
      <p>
        <span className="font-medium">Export everything as plain files</span> whenever you like. After you cancel we keep your data for 60 days, then delete it.
      </p>
    ),
  },
];

export default function PlanDetailsExample() {
  return (
    <div className="mx-auto w-full max-w-[560px] py-4">
      <div className="rounded-2xl border border-border bg-muted/50 p-5 sm:p-6">
        <p className="text-[12px] font-medium tracking-wide text-muted-foreground uppercase">Team plan · €48 a month</p>
        <h3 className="mt-1 mb-5 text-[17px] font-semibold tracking-tight">What is included</h3>
        <PillAccordion label="Plan details" items={ITEMS} defaultValue="storage" />
      </div>
    </div>
  );
}
