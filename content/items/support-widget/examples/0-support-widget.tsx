"use client";

import { SupportWidget } from "@/components/ui/some-uiux/support-widget/support-widget";

export const title = "Support Widget";

/** A stand-in app page behind the widget: drawn blocks only, so the widget is the one thing to read. */
function AppBackdrop() {
  return (
    <div aria-hidden="true" className="absolute inset-0 flex flex-col gap-4 p-5">
      <div className="flex items-center gap-3">
        <span className="size-6 rounded-[7px] bg-foreground/15" />
        <span className="h-2.5 w-24 rounded-full bg-foreground/12" />
        <span className="ml-auto h-2.5 w-16 rounded-full bg-foreground/8" />
      </div>
      <div className="grid flex-1 grid-cols-3 gap-3 sm:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2 rounded-[10px] bg-muted/70 p-3">
            <span className="h-2 w-3/4 rounded-full bg-foreground/12" />
            <span className="h-14 rounded-[8px] bg-foreground/6" />
            <span className="h-2 w-1/2 rounded-full bg-foreground/8" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SupportWidgetExample() {
  return (
    <div className="relative mx-auto h-[620px] w-full max-w-[760px] overflow-hidden rounded-[14px] bg-background shadow-[0_0_0_1px_var(--border)]">
      <AppBackdrop />
      <SupportWidget defaultOpen />
    </div>
  );
}
