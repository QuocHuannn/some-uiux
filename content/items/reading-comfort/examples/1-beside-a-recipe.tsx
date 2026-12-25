"use client";

import { ReadingControls, ReadingRegion, useReadingComfort } from "@/components/ui/some-uiux/reading-comfort/reading-comfort";

export const title = "Beside a recipe";

export default function RecipeExample() {
  const reading = useReadingComfort({ storageKey: "demo:reading-recipe", defaults: { size: 112, width: "narrow", paper: "cream" } });
  return (
    <div className="mx-auto grid w-full max-w-4xl items-start gap-6 px-4 py-8 md:grid-cols-[17rem_minmax(0,1fr)]">
      <aside aria-label="Reading settings" className="rounded-xl border border-border bg-card p-4 md:sticky md:top-6">
        <ReadingControls reading={reading} hide={["width"]} />
      </aside>
      <ReadingRegion settings={reading.settings} className="rounded-xl border border-border bg-card p-6 text-[15px] sm:p-8">
        <h2>Potato soup for a cold kitchen</h2>
        <p className="text-muted-foreground">Four bowls, forty minutes, one pot. Set the text large and lean the tablet against the bread bin.</p>
        <h3>You need</h3>
        <ul>
          <li>800 g floury potatoes, peeled and cut small</li>
          <li>2 leeks, the white and the pale green</li>
          <li>40 g butter</li>
          <li>1 litre of stock, warm</li>
          <li>A bay leaf, salt, and more pepper than you think</li>
        </ul>
        <h3>Then</h3>
        <ol>
          <li>Melt the butter over a low flame. Add the leeks and a pinch of salt, put the lid on, and leave them for ten minutes. They should go soft, not brown.</li>
          <li>Add the potatoes and the bay leaf and stir until everything shines. Pour in the stock.</li>
          <li>Simmer for twenty minutes, until a potato gives up when you press it against the side.</li>
          <li>Take out the bay leaf. Crush about half of the soup with a masher, so it is thick but not smooth.</li>
          <li>Taste. It will want salt.</li>
        </ol>
      </ReadingRegion>
    </div>
  );
}
