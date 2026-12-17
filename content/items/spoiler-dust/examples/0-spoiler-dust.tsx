"use client";

import { useState, type ReactNode } from "react";
import { Eye, EyeOff, Star } from "lucide-react";
import { SpoilerDust, SpoilerItem } from "@/components/ui/some-uiux/spoiler-dust/spoiler-dust";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Spoiler Dust";

function Stars({ n }: { n: number }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={`${n} out of 5 stars`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} aria-hidden className={i < n ? "size-3.5 fill-chart-4 text-chart-4" : "size-3.5 text-muted-foreground/40"} />
      ))}
    </span>
  );
}

function Review({ who, when, stars, children }: { who: string; when: string; stars: number; children: ReactNode }) {
  return (
    <li className="flex flex-col gap-2 border-b border-border px-5 py-4 last:border-0">
      <div className="flex items-center gap-2.5">
        <span aria-hidden className="grid size-7 place-items-center rounded-full bg-muted text-[11px] font-semibold">
          {who
            .split(" ")
            .map((w) => w[0])
            .join("")}
        </span>
        <span className="text-sm font-medium">{who}</span>
        <span className="text-xs text-muted-foreground">{when}</span>
        <span className="ml-auto">
          <Stars n={stars} />
        </span>
      </div>
      <div className="text-sm leading-relaxed text-pretty">{children}</div>
    </li>
  );
}

const IDS = ["letters", "ending", "map"] as const;

export default function SpoilerDustExample() {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const hidden = IDS.filter((id) => !open[id]).length;
  const set = (id: string) => (v: boolean) => setOpen((o) => ({ ...o, [id]: v }));
  const allOpen = hidden === 0;

  return (
    <div className="mx-auto w-full max-w-[520px] py-4">
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-baseline justify-between border-b border-border px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold">The Glass Orchard</h3>
            <p className="text-xs text-muted-foreground">Reader reviews · spoilers hidden</p>
          </div>
          <span className="text-xs text-muted-foreground tabular-nums">3 reviews</span>
        </div>
        <SpoilerDust>
          <ul>
            <Review who="Ama Kwarteng" when="2 days ago" stars={5}>
              Took me two evenings. I never guessed that{" "}
              <SpoilerItem label="the twist" open={!!open.letters} onOpenChange={set("letters")}>
                the gardener had been writing the letters to herself
              </SpoilerItem>
              , and I reread the first chapter straight after.
            </Review>
            <Review who="Teo Ruiz" when="last week" stars={3}>
              Lovely sentences, sleepy middle. The final page almost won me over:{" "}
              <SpoilerItem label="the ending" open={!!open.ending} onOpenChange={set("ending")}>
                the orchard burns and nobody leaves
              </SpoilerItem>
              .
            </Review>
            <Review who="Hana Park" when="March" stars={4}>
              <p className="mb-2.5">My sketch of the house, if you want to check the clue in chapter nine yourself:</p>
              <SpoilerItem block label="annotated floor plan" open={!!open.map} onOpenChange={set("map")} className="aspect-[16/10] w-full max-w-[320px] rounded-lg">
                <svg viewBox="0 0 160 100" className="size-full bg-muted" role="img" aria-label="Floor plan of the house with the greenhouse marked as the place the letters were hidden">
                  <rect x="12" y="12" width="136" height="76" rx="2" className="fill-card stroke-foreground/50" strokeWidth="1.5" />
                  <path d="M70 12v44M70 56h78M110 56v32M12 50h40" className="stroke-foreground/40" strokeWidth="1.2" />
                  <rect x="112" y="60" width="34" height="26" className="fill-chart-3/25" />
                  <path d="M122 67l14 12M136 67l-14 12" className="stroke-chart-5" strokeWidth="2.4" strokeLinecap="round" />
                  <text x="30" y="34" className="fill-muted-foreground text-[7px]">hall</text>
                  <text x="98" y="36" className="fill-muted-foreground text-[7px]">study</text>
                  <text x="114" y="96" className="fill-muted-foreground text-[6px]">greenhouse</text>
                </svg>
              </SpoilerItem>
            </Review>
          </ul>
        </SpoilerDust>
        <div className="flex items-center justify-between border-t border-border px-5 py-3">
          <span className="text-xs text-muted-foreground tabular-nums">{hidden === 0 ? "Nothing hidden" : `${hidden} of ${IDS.length} spoilers hidden`}</span>
          <Button size="sm" variant="secondary" icon={allOpen ? <EyeOff /> : <Eye />} onClick={() => setOpen(Object.fromEntries(IDS.map((id) => [id, !allOpen])))}>
            {allOpen ? "Cover all" : "Uncover all"}
          </Button>
        </div>
      </div>
    </div>
  );
}
