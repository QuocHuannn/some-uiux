"use client";

import { HeroGlobe } from "@/components/ui/some-uiux/hero-globe/hero-globe";
import { Button } from "@/components/ui/some-uiux/button";
import { REGIONS } from "./regions";

export const title = "In a hero";
export const flush = true;

export default function InAHeroExample() {
  return (
    <section className="relative overflow-hidden bg-background">
      <div className="mx-auto grid max-w-[1040px] items-center gap-6 px-6 pt-12 md:grid-cols-[1fr_1.05fr] md:gap-2 md:pt-0">
        <div className="md:py-20">
          <p className="text-[13px] font-medium text-primary">9 regions · one endpoint</p>
          <h2 className="mt-3 text-[32px] leading-[1.1] font-semibold tracking-tight text-balance sm:text-[40px]">Inference that runs close to your users</h2>
          <p className="mt-4 max-w-[440px] text-[15px] leading-relaxed text-pretty text-muted-foreground">
            Requests go to the nearest healthy region and fail over on their own. Pin a workspace to one region when your data has to stay there.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button>Get an API key</Button>
            <Button variant="secondary">See the regions</Button>
          </div>
        </div>
        {/* The globe runs past the bottom edge and fades out there, so it reads as a horizon rather than an object in a box. */}
        <div className="-mb-[22%] [mask-image:linear-gradient(to_bottom,black_55%,transparent_78%)] md:-mb-[30%]">
          <HeroGlobe markers={REGIONS} longitude={-20} tilt={24} scale={1.08} label="Inference regions" />
        </div>
      </div>
    </section>
  );
}
