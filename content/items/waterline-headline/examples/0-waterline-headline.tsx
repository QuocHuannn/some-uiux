"use client";

import { WaterlineHeadline } from "@/components/ui/some-uiux/waterline-headline/waterline-headline";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Waterline Headline";
export const flush = true;

export default function WaterlineHeadlineExample() {
  return (
    <WaterlineHeadline
      title="Swim before work"
      titleClassName="px-5 text-center sm:px-10"
      className="flex min-h-[27rem] flex-col items-center pt-16 sm:min-h-[31rem] sm:pt-20"
    >
      <div className="flex flex-1 flex-col items-center justify-end gap-5 px-6 pt-14 pb-10 text-center sm:pb-12">
        <p className="max-w-[40ch] text-pretty text-[15.5px] leading-relaxed">The tidal pool opens at 6:00 from May to September. Bring a towel; the sauna is already warm.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button>Book a morning</Button>
          <Button variant="ghost" className="text-foreground">See the tides</Button>
        </div>
      </div>
    </WaterlineHeadline>
  );
}
