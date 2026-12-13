"use client";

import { HeroAtmospheric, HeroAtmosphericAction } from "@/components/ui/some-uiux/hero-atmospheric/hero-atmospheric";
import { MORNING, NIGHT } from "../scenes";

export const title = "Auto Light and Dark pair";

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <HeroAtmospheric
        image={{ light: MORNING, dark: NIGHT }}
        tone="auto"
        parallax
        as="h2"
        brand={
          <>
            <span aria-hidden="true" className="size-2 rounded-full bg-current opacity-80" />
            Horizon
          </>
        }
        navAction={
          <HeroAtmosphericAction href="#theme" variant="chip">
            Auto theme
          </HeroAtmosphericAction>
        }
        eyebrow="Theme-aware horizon"
        title="Morning light by day, copper dusk by night"
        subtitle="Pass a light and dark image pair with tone set to auto. Toggle the site theme to shift the sky veil, ink and landscape together with zero hydration flash."
        actions={<HeroAtmosphericAction href="#start">Start with your scene</HeroAtmosphericAction>}
      />
    </div>
  );
}
