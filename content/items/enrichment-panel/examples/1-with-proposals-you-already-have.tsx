"use client";

import { EnrichmentPanel } from "@/components/ui/some-uiux/blocks/crm/enrichment-panel/enrichment-panel";
import { FIELDS, SUBJECT } from "./demo-data";

export const title = "With proposals you already have";

export default function EnrichmentPanelProposals() {
  return <EnrichmentPanel subject={SUBJECT} fields={FIELDS} onApply={() => {}} />;
}
