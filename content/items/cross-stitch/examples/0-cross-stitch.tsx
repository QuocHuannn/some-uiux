"use client";

import { Button } from "@/components/ui/some-uiux/button";
import { CrossStitch, KINGFISHER } from "@/components/ui/some-uiux/cross-stitch/cross-stitch";

export const title = "Cross Stitch";
export const flush = true;

const THREADS = Object.values(KINGFISHER.threads).map((t) => (typeof t === "string" ? { color: t, name: t } : t));
const FACTS = [
  ["Finished", "11 × 8 cm"],
  ["Cloth", "14-count linen"],
  ["Evenings", "About six"],
];

/** A shop page for a sewing kit: the picture on it is sewn while you look. */
export default function CrossStitchExample() {
  return (
    <article className="mx-auto grid w-full max-w-[920px] gap-x-7 gap-y-5 px-4 py-6 sm:grid-cols-[minmax(0,1fr)_178px] sm:px-6">
      <CrossStitch pattern={KINGFISHER} alt="A kingfisher with a teal back and an orange chest, sitting on a willow branch with red berries" margin={3} />
      <div className="flex min-w-0 flex-col sm:py-2">
        <h3 className="m-0 text-[21px] leading-tight font-semibold tracking-[-0.015em]">Kingfisher kit</h3>
        <p className="m-0 mt-2 text-[13.5px] leading-relaxed text-muted-foreground">Cloth, two needles, a chart and sixteen threads, cut to length.</p>
        <ul aria-label="Threads in the kit" className="m-0 mt-4 grid w-full max-w-[200px] list-none grid-cols-8 gap-1.5 p-0">
          {THREADS.map((t) => (
            <li key={t.name} title={t.name} className="aspect-square rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.14)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.16)]" style={{ background: t.color }}>
              <span className="sr-only">{t.name}</span>
            </li>
          ))}
        </ul>
        <dl className="m-0 mt-4 grid gap-2 text-[13px]">
          {FACTS.map(([name, value]) => (
            <div key={name} className="flex justify-between gap-3 border-t pt-2">
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="m-0 text-end font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="m-0 mt-5 text-[19px] font-semibold tabular-nums sm:mt-auto sm:pt-5">€28</p>
        <Button size="lg" className="mt-2.5 w-full">
          Add to basket
        </Button>
      </div>
    </article>
  );
}
