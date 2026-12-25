"use client";

import { ReadingButton, ReadingRegion, useReadingComfort } from "@/components/ui/some-uiux/reading-comfort/reading-comfort";

export const title = "Reading Comfort";
export const flush = true;

export default function ReadingComfortExample() {
  const reading = useReadingComfort({ storageKey: "demo:reading-essay" });
  return (
    <div>
      <header className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-4 px-4">
          <p className="min-w-0 truncate text-[14px] font-medium">The Ferry Letter, no. 31</p>
          <ReadingButton reading={reading} />
        </div>
      </header>
      <ReadingRegion settings={reading.settings} className="px-4 py-10 sm:py-14">
        <article>
          <h1>The last boat is the best one</h1>
          <p className="text-muted-foreground">A nine-minute read, written on the 22:40.</p>
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element -- must work outside Next.js */}
            <img src="/demo/workspace/bridge-dusk.webp" alt="A stone bridge with its lamps lit at dusk" width={1536} height={1024} />
            <figcaption>From the upper deck, a little before we cast off.</figcaption>
          </figure>
          <p>Nobody takes the last ferry by accident. The people on the 17:15 are going home; the people on the 22:40 have been somewhere, and most of them would like to tell you about it. I started riding it in March because I had missed the one before. By May I was missing it on purpose.</p>
          <h2>What you can carry</h2>
          <p>A cello, if you ask. Two goats, once, in a horse trailer with the lights off so they would sleep. A wedding cake in four boxes on four laps, passed along the bench at every swell by people who had met ten minutes earlier and were, for the length of the crossing, a team.</p>
          <blockquote>
            <p>“You learn who has a steady hand,” the deckhand told me. “Then you learn who thinks they do.”</p>
          </blockquote>
          <p>There is a list by the wheelhouse of what does not come aboard. It is short and has been corrected by hand:</p>
          <ul>
            <li>Bees, unless the hive is strapped and the captain has been told.</li>
            <li>Anything that is still wet from the paint shop.</li>
            <li>Fireworks. This one is underlined.</li>
          </ul>
          <h2>The light on the far side</h2>
          <p>Halfway over, the engine note drops and the cabin lamps go down, so the crew can see. You notice then how much of the shore is lit by single windows. Somebody is up with a child. Somebody is reading. In the house on the point a kitchen light goes on when the boat passes, every night, and goes off again before we land.</p>
          <p>I asked about it, of course. It is the mother of the engineer. She has never said why she does it, and he has never asked, and that seemed to everyone on the bench to be a perfectly good arrangement.</p>
        </article>
      </ReadingRegion>
      <footer className="mx-auto max-w-4xl border-t border-border px-4 py-6 text-[13px] text-muted-foreground">The bar above and this line keep their size. Only the letter changes.</footer>
    </div>
  );
}
