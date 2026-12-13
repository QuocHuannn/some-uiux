"use client";

import { MediaFrame } from "@/components/ui/some-uiux/blocks/marketing/section-heading";
import { ScrollOverHero } from "@/components/ui/some-uiux/blocks/marketing/scroll-over-hero";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "With a video";
export const flush = true;

const POSTER =
  "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2016%209%22%3E%3Crect%20width%3D%2216%22%20height%3D%229%22%20fill%3D%22%231c1c20%22%2F%3E%3Crect%20x%3D%221.2%22%20y%3D%221.2%22%20width%3D%2213.6%22%20height%3D%226.6%22%20rx%3D%22.4%22%20fill%3D%22%232a2a30%22%2F%3E%3C%2Fsvg%3E";

export default function Example() {
  return (
    <>
      <div className="h-[640px] overflow-y-auto overscroll-contain bg-background">
        <ScrollOverHero
          eyebrow="Product tour"
          title="Two minutes from install to first run"
          description="The video loads only when played, so the hero stays light."
          actions={[{ label: "Install", href: "#install" }]}
          media={<MediaFrame chrome aspect="16 / 9" className="rounded-none border-0" video={{ src: "/demo/marketing/product-tour.mp4", poster: POSTER, label: "Play the product tour" }} />}
        />
        <div className="h-24" />
      </div>
      <ExamplePanel>
        <p className="text-center text-[12px] text-muted-foreground">Scroll inside the preview</p>
      </ExamplePanel>
    </>
  );
}
