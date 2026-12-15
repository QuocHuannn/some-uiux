"use client";

import type { ReactNode } from "react";
import { TocProgress, type TocProgressItem } from "@/components/ui/some-uiux/toc-progress/toc-progress";

export const title = "Page scroll";

/* No scroll container: the TOC follows the page itself, from a sticky column beside the article. */
const ITEMS: TocProgressItem[] = [
  { id: "toc-3-brief", label: "The brief" },
  { id: "toc-3-site", label: "Choosing the site" },
  { id: "toc-3-soil", label: "Soil and drainage", level: 2 },
  { id: "toc-3-light", label: "Light through the year", level: 2 },
  { id: "toc-3-plan", label: "Planting plan" },
  { id: "toc-3-care", label: "First season care" },
];

const P = ({ children }: { children: ReactNode }) => <p className="mt-2.5 text-[13.5px] leading-[22px] text-muted-foreground">{children}</p>;

export default function TocProgressPageExample() {
  return (
    <div className="mx-auto grid w-full max-w-[820px] gap-5 px-4 py-8 sm:grid-cols-[200px_minmax(0,1fr)] sm:items-start">
      <div className="rounded-[12px] border border-border bg-card px-4 py-3 sm:sticky sm:top-4">
        <TocProgress items={ITEMS} offset={32} title="Community garden" />
      </div>
      <article className="rounded-[12px] border border-border bg-card px-5 py-6 sm:px-7">
        <h2 id="toc-3-brief" className="text-[16px] font-semibold tracking-tight text-foreground">
          The brief
        </h2>
        <P>The residents&apos; association asked for a shared garden on the empty lot behind the library: twelve raised beds, a tool shed, and somewhere to sit in the shade. The budget came from a neighbourhood grant and two bake sales.</P>
        <P>Everything had to be reachable from a wheelchair and easy to look after for volunteers who might only come once a month.</P>
        <h2 id="toc-3-site" className="mt-9 text-[16px] font-semibold tracking-tight text-foreground">
          Choosing the site
        </h2>
        <P>The lot is long and narrow, running east to west, with a brick wall along the north side that holds the warmth late into the evening.</P>
        <h3 id="toc-3-soil" className="mt-6 text-[14px] font-semibold text-foreground">
          Soil and drainage
        </h3>
        <P>Test pits found a thin layer of topsoil over compacted rubble. Rather than dig it out, the beds sit on top, 60 centimetres deep, filled with a mix of compost and sandy loam that drains in minutes after a storm.</P>
        <P>A gravel path between the beds slopes gently to a soakaway at the low corner, so standing water never reaches the shed.</P>
        <h3 id="toc-3-light" className="mt-6 text-[14px] font-semibold text-foreground">
          Light through the year
        </h3>
        <P>A plane tree on the street side shades the western third of the lot from May to October. Leafy greens and herbs go there; tomatoes, beans and squash take the open middle and the warm strip by the wall.</P>
        <h2 id="toc-3-plan" className="mt-9 text-[16px] font-semibold tracking-tight text-foreground">
          Planting plan
        </h2>
        <P>Each bed has a sign with what grows there, when to pick it, and who to ask. Four beds belong to the primary school next door, which plants them with each new class in spring.</P>
        <P>Perennials along the wall, rosemary, lavender and a fig, keep the garden green through the winter when the beds are resting under straw.</P>
        <h2 id="toc-3-care" className="mt-9 text-[16px] font-semibold tracking-tight text-foreground">
          First season care
        </h2>
        <P>A rota on the shed door lists who waters each week. Drip lines on a timer cover the hottest weeks of August, when most volunteers are away.</P>
        <P>The first harvest supper is planned for late September, at the long table under the plane tree.</P>
      </article>
    </div>
  );
}
