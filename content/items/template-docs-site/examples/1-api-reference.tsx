"use client";

import { useState } from "react";
import { DocsSiteTemplate } from "@/components/ui/some-uiux/blocks/templates/docs-site";

export const title = "API reference";
export const flush = true;

export default function ApiReferenceExample() {
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  return (
    <div ref={setRoot} className="h-[var(--su-full-h,var(--su-showcase-h,720px))] overflow-auto rounded-b-2xl bg-background">
      <DocsSiteTemplate scrollRoot={root} defaultView="api-create" />
    </div>
  );
}
