"use client";

import { RibbonButton } from "@/components/ui/some-uiux/ribbon-button/ribbon-button";

export const title = "States and colours";
export const flush = true;

export default function RibbonStatesExample() {
  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-x-8 gap-y-6 px-5 py-8 sm:grid-cols-2 sm:py-10">
      <RibbonButton ribbonColor="oklch(0.72 0.14 75)" hint="With a colour of its own">
        Seal the letter for ten years
      </RibbonButton>
      <RibbonButton status="error" error="The page is still a draft." ribbonColor="var(--foreground)">
        Publish the album
      </RibbonButton>
      <RibbonButton defaultStatus="working" workingLabel="Publishing">
        Publish the album
      </RibbonButton>
      <RibbonButton defaultStatus="done" doneLabel="Published">
        Publish the album
      </RibbonButton>
      <RibbonButton disabled hint="Only the owner can do this">
        Hand over the keys
      </RibbonButton>
      <div dir="rtl" lang="ar">
        <RibbonButton ribbonColor="oklch(0.62 0.13 160)" doneLabel="تم الإرسال">
          إرسال الهدية
        </RibbonButton>
      </div>
    </div>
  );
}
