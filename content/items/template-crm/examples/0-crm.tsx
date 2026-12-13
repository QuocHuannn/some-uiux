"use client";

import { CrmTemplate } from "@/components/ui/some-uiux/blocks/crm/template-crm/template-crm";

export const title = "CRM";
export const flush = true;

export default function CrmExample() {
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))] overflow-hidden rounded-b-2xl bg-background">
      <CrmTemplate layout="fill" embedded labelPrefix="Example" />
    </div>
  );
}
