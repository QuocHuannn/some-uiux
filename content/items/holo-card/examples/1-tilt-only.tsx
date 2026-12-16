"use client";

import { HoloCard } from "@/components/ui/some-uiux/holo-card/holo-card";

export const title = "Tilt only";

const STOCK = "oklch(0.27 0.06 300)";

/** A badge with no back: it leans and catches the light, but it is not a button and takes no focus. */
export default function HoloCardTiltOnlyExample() {
  return (
    <div className="grid place-items-center gap-4 px-4 py-10">
      <HoloCard
        label="Badge: 30 mornings in a row"
        maxTilt={18}
        className="w-[min(100%,220px)] [--su-holo-card-r:28px]"
        front={
          <div className="flex size-full flex-col items-center justify-center gap-3 p-5 text-center text-white" style={{ background: `radial-gradient(120% 80% at 50% 0%, color-mix(in oklab, var(--chart-5) 34%, ${STOCK}), ${STOCK} 70%)` }}>
            <svg viewBox="0 0 64 64" aria-hidden="true" className="size-16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="32" cy="36" r="13" />
              <path d="M32 8v8M14 18l5 5M50 18l-5 5M8 36h6M50 36h6" />
              <path d="M10 52h44" strokeOpacity="0.6" />
            </svg>
            <p className="text-[34px] leading-none font-semibold tabular-nums">30</p>
            <p className="text-[13px] leading-snug text-white/75">mornings in a row before work</p>
            <span className="mt-1 rounded-full bg-white/14 px-2.5 py-0.5 text-[11px] font-medium">Early riser</span>
          </div>
        }
      />
      <p className="max-w-[16rem] text-center text-[13px] text-muted-foreground">Without a back the card only leans, so it can sit inside a link or a list item.</p>
    </div>
  );
}
