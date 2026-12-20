"use client";

import { ElasticLine } from "@/components/ui/some-uiux/elastic-line/elastic-line";

export const title = "Vertical";

export default function ElasticLineVerticalExample() {
  return (
    <div className="mx-auto grid w-full max-w-[620px] grid-cols-[1fr_auto_1fr] items-stretch gap-2 px-5 py-12">
      <div className="flex flex-col justify-center gap-2 text-right">
        <p className="text-[13px] text-muted-foreground">Before</p>
        <p className="text-[22px] leading-tight font-semibold tracking-tight sm:text-[28px]">Ink on paper</p>
      </div>
      <ElasticLine orientation="vertical" release={40} className="h-auto min-h-44 w-14 text-foreground/40 sm:w-20" />
      <div className="flex flex-col justify-center gap-2">
        <p className="text-[13px] text-muted-foreground">After</p>
        <p className="text-[22px] leading-tight font-semibold tracking-tight sm:text-[28px]">Light on glass</p>
      </div>
    </div>
  );
}
