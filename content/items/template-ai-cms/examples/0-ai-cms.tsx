"use client";

import { AiCmsTemplate } from "@/components/ui/some-uiux/blocks/crm/template-ai-cms/template-ai-cms";

export const title = "AI CMS";
export const flush = true;

export default function AiCmsExample() {
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))] overflow-hidden rounded-b-2xl">
      <AiCmsTemplate layout="fill" embedded labelPrefix="Example" />
    </div>
  );
}
