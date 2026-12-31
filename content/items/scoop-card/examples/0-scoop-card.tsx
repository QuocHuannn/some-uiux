"use client";

import { ScoopCard } from "@/components/ui/some-uiux/scoop-card/scoop-card";

export const title = "Scoop Card";
export const flush = true;

const GOODS = [
  { name: "Net-loft blue", kind: "Ink, 50 ml", line: "Iron gall, slow to dry, darkens for a day after you write.", price: "$18", src: "/demo/stationery/ink-bottle.webp" },
  { name: "Harbour tape", kind: "Washi, set of 3", line: "Sage, mustard and rose. Lifts off again without a mark.", price: "$9", src: "/demo/stationery/washi-tape.webp" },
  { name: "Pine ledger", kind: "Notebook, A5", line: "Ruled pages that stay open flat, cloth over board.", price: "$24", src: "/demo/stationery/notebook.webp" },
];

export default function ScoopCardExample() {
  return (
    <div className="bg-muted/60 px-4 py-14 [--su-scoop-page:var(--muted)] dark:bg-muted/25 sm:py-20">
      <ul className="mx-auto grid max-w-3xl gap-10 sm:grid-cols-3 sm:gap-5">
        {GOODS.map((g) => (
          <li key={g.name} className="grid">
            <ScoopCard
              size={132}
              sink={0.42}
              gap={9}
              fillet={18}
              radius={24}
              liftOn="card"
              shadow="lg"
              object={
                // eslint-disable-next-line @next/next/no-img-element -- must work outside Next.js
                <img src={g.src} alt="" className="object-cover" />
              }
              className="flex flex-col px-5 pt-[calc(var(--su-scoop-depth)+18px)] pb-5 text-center"
            >
              <p className="text-[12px] text-muted-foreground">{g.kind}</p>
              <h3 className="mt-1 text-[17px] font-semibold tracking-tight">
                <a href={`#${g.name.toLowerCase().replaceAll(" ", "-")}`} className="rounded-sm outline-none after:absolute after:inset-0 after:rounded-[24px] focus-visible:after:ring-2 focus-visible:after:ring-ring">
                  {g.name}
                </a>
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-pretty text-muted-foreground">{g.line}</p>
              <p className="mt-auto pt-4 text-[15px] font-medium tabular-nums">{g.price}</p>
            </ScoopCard>
          </li>
        ))}
      </ul>
    </div>
  );
}
