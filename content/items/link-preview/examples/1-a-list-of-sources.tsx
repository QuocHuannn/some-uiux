"use client";

import { LinkPreview } from "@/components/ui/some-uiux/link-preview/link-preview";

export const title = "A list of sources";

export default function SourcesExample() {
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-2 py-4">
      <p className="mb-1 text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase">Sources</p>
      <LinkPreview layout="compact" href="https://harbour.example.org/history" siteName="Harbour Trust" title="Two hundred years of the old harbour" description="How the fishing fleet shaped the town." image="/demo/workspace/harbour-morning.webp" />
      <LinkPreview layout="compact" href="https://markets.example.net/weekend" title="Weekend markets worth the trip" description="Twelve markets, what to buy and when to go." image="/demo/workspace/market-stalls.webp" />
      <LinkPreview layout="compact" href="https://notes.example.com/a-very-long-path/that-keeps-going/and-going" title="A page with no picture and a title long enough to need two lines in a narrow column" />
      <LinkPreview layout="compact" href="https://bridges.example.com/river" siteName="River walks" title="The river bridges at night" description="A two-hour walk past seven bridges." image="/demo/workspace/bridge-dusk.webp" />
    </div>
  );
}
