"use client";

import { GrainTexture } from "@/components/ui/some-uiux/grain-texture/grain-texture";

export const title = "Textured cards";
export const flush = true;

export default function TexturedCardsExample() {
  return (
    <div className="mx-auto grid max-w-4xl gap-4 px-4 py-10 sm:grid-cols-2 sm:px-8">
      {/* Over a photo: the grain goes on top (overlay) and flickers like film. */}
      <GrainTexture overlay animated grain="fine" intensity={1.2} className="aspect-[4/3] rounded-2xl border bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/demo/workspace/window-light.webp" alt="Morning light falling across a desk by a window" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-x-3 bottom-3 z-20 rounded-xl bg-background/85 px-3 py-2">
          <p className="text-[13px] font-medium">Studio session</p>
          <p className="text-[12px] text-muted-foreground">Captioned by the vision agent · 0.4s</p>
        </div>
      </GrainTexture>

      {/* Over a gradient: the grain breaks up banding in the soft colour. */}
      <GrainTexture
        grain="medium"
        intensity={1.1}
        className="flex aspect-[4/3] flex-col justify-between rounded-2xl border p-5"
        style={{
          background:
            "radial-gradient(80% 90% at 0% 0%, color-mix(in oklab, var(--chart-1) 45%, transparent), transparent 70%), radial-gradient(70% 80% at 100% 100%, color-mix(in oklab, var(--chart-3) 40%, transparent), transparent 70%), var(--card)",
        }}
      >
        <p className="text-[13px] font-medium text-foreground">Tokens this month</p>
        <div>
          <p className="text-[36px] leading-none font-semibold tracking-[-0.02em] tabular-nums">38.2M</p>
          <p className="mt-2 text-[13px] text-foreground/75">Up 12% on November · $214.60 spent</p>
        </div>
      </GrainTexture>
    </div>
  );
}
