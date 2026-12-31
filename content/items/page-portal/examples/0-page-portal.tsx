"use client";

import { useState } from "react";
import { PagePortal, PagePortalBack, PagePortalDoor, PagePortalWindow, type PortalWorldName } from "@/components/ui/some-uiux/page-portal/page-portal";

export const title = "Page Portal";
export const flush = true;

const VISITS: { href: string; name: string; when: string; world: PortalWorldName; intro: string; facts: [string, string][] }[] = [
  {
    href: "/night-walk",
    name: "Night walk",
    when: "Fridays, 21:30",
    world: "night",
    intro: "Two hours on the ridge without a lamp. Your eyes need twenty minutes, then there is more to see than you can name.",
    facts: [
      ["Meet at", "The upper gate"],
      ["Bring", "A warm layer, no torch"],
      ["Group", "Up to 9"],
    ],
  },
  {
    href: "/tide-pools",
    name: "Tide pools",
    when: "At low water",
    world: "deep",
    intro: "We follow the sea out and turn round when it does. Boots that may get wet, and a slow pace so nothing hides.",
    facts: [
      ["Meet at", "The slipway"],
      ["Bring", "Boots, a towel"],
      ["Group", "Up to 14"],
    ],
  },
  {
    href: "/cloud-hut",
    name: "Cloud hut",
    when: "Daily, 05:40",
    world: "clouds",
    intro: "The first cable car up, before the valley fills with cloud. Breakfast is bread, eggs and the view.",
    facts: [
      ["Meet at", "The lower station"],
      ["Bring", "Sunglasses"],
      ["Group", "Up to 20"],
    ],
  },
];

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

function Start() {
  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto p-5 sm:p-8">
      <h2 className="text-[28px] leading-tight font-semibold tracking-tight sm:text-[34px]">Three ways out</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        {VISITS.map((v) => (
          <PagePortalDoor key={v.href} href={v.href} label={v.name} className="group flex items-center gap-4 rounded-[26px] p-3 sm:block">
            <PagePortalWindow world={v.world} className="h-28 w-24 shrink-0 rounded-t-[3rem] rounded-b-2xl sm:h-64 sm:w-full sm:rounded-t-[7.5rem]" />
            <div className="sm:px-1.5 sm:pt-4 sm:pb-1.5">
              <h3 className="text-[17px] font-semibold underline-offset-4 group-hover:underline">{v.name}</h3>
              <p className="mt-0.5 text-[14px] text-muted-foreground">{v.when}</p>
            </div>
          </PagePortalDoor>
        ))}
      </div>
    </div>
  );
}

function Visit({ visit }: { visit: (typeof VISITS)[number] }) {
  return (
    <div className="flex h-full flex-col gap-8 overflow-y-auto p-5 sm:p-8">
      <PagePortalBack href="/" label="Three ways out" className="self-start">
        All visits
      </PagePortalBack>
      <div className="max-w-[34rem]">
        <h2 className="text-[40px] leading-none font-semibold tracking-tight sm:text-[56px]">{visit.name}</h2>
        <p className="mt-5 text-[17px] leading-relaxed text-pretty text-muted-foreground">{visit.intro}</p>
      </div>
      <dl className="grid max-w-[34rem] divide-y border-y text-[15px]">
        {visit.facts.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-3">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function PagePortalExample() {
  const [path, setPath] = useState("/");
  const visit = VISITS.find((v) => v.href === path);
  return (
    <div className="flex justify-center p-3 sm:p-6">
      <PagePortal
        cover="stage"
        navigate={async (href) => {
          await wait(350);
          setPath(href);
        }}
        className="h-[35.5rem] w-full max-w-[880px] rounded-3xl sm:h-[31rem] border bg-background"
      >
        {visit ? <Visit visit={visit} /> : <Start />}
      </PagePortal>
    </div>
  );
}
