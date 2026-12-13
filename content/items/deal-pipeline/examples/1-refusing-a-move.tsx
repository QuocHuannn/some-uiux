"use client";

import { DealPipeline, type DealMove } from "@/components/ui/some-uiux/blocks/crm/deal-pipeline";
import { DEALS, STAGES, TODAY } from "./demo-data";

export const title = "Refusing a move";

const deals = DEALS.filter((d) => d.stage === "qualified" || d.stage === "proposal");
const rank = (id: string) => STAGES.findIndex((s) => s.id === id);

/** A deal only moves forward: a drop on an earlier stage is refused and the deal goes back. */
const onMove = (move: DealMove) => rank(move.to) >= rank(move.from);

export default function DealPipelineRefuse() {
  return <DealPipeline stages={STAGES} defaultDeals={deals} today={TODAY} onMove={onMove} surface="none" className="p-2" />;
}
