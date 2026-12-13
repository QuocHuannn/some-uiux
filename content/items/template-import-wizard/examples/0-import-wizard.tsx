"use client";

import { ImportWizardTemplate } from "@/components/ui/some-uiux/blocks/crm/template-import-wizard/template-import-wizard";

export const title = "Import Wizard";
export const flush = true;

export default function ImportWizardExample() {
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,820px))] overflow-hidden rounded-b-2xl bg-background">
      <ImportWizardTemplate layout="fill" embedded labelPrefix="Example" />
    </div>
  );
}
