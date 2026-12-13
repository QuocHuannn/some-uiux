"use client";

import { EnrichmentPanel } from "@/components/ui/some-uiux/blocks/crm/enrichment-panel/enrichment-panel";
import { FIELDS, SUBJECT } from "./demo-data";

export const title = "On a phone";

const PHONE_FIELDS = FIELDS.slice(0, 3);

export default function EnrichmentPanelPhone() {
  return <EnrichmentPanel subject={SUBJECT} fields={PHONE_FIELDS} onApply={() => {}} className="mx-auto max-w-[390px]" />;
}
