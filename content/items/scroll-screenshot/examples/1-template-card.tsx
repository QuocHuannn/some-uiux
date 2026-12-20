"use client";

import { ScrollScreenshot } from "@/components/ui/some-uiux/scroll-screenshot/scroll-screenshot";
import { Button } from "@/components/ui/some-uiux/button";
import { PantryPage } from "./demo-data";

export const title = "Template card";

export default function TemplateCardExample() {
  return (
    <div className="grid place-items-center px-4 py-10">
      <article aria-labelledby="ss-tpl" className="w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
        <div className="border-b border-border bg-muted/60 px-3 py-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="size-2 rounded-full bg-foreground/15" />
            <span className="size-2 rounded-full bg-foreground/15" />
            <span className="size-2 rounded-full bg-foreground/15" />
            <span className="ml-2 h-4 flex-1 rounded-full bg-background" />
          </div>
        </div>
        <ScrollScreenshot alt="Preview of the Larder template: hero, menu grid, steps, reviews and footer" variant="bounce" duration={7000} className="aspect-[16/11] rounded-none border-0">
          <PantryPage />
        </ScrollScreenshot>
        <div className="flex items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <h3 id="ss-tpl" className="text-[14px] font-semibold">
              Larder
            </h3>
            <p className="text-[12.5px] text-muted-foreground">Food and subscription shops · 7 pages</p>
          </div>
          <Button size="sm" variant="secondary">
            Use template
          </Button>
        </div>
      </article>
    </div>
  );
}
