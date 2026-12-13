"use client";

import { PromptTemplates } from "@/components/ui/some-uiux/prompt-templates/prompt-templates";
import { TEMPLATES, VALUES } from "./0-prompt-templates";

export const title = "Ready to use";

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-[880px]">
      <PromptTemplates templates={TEMPLATES} defaultSelected="sql" defaultValues={VALUES} />
    </div>
  );
}
