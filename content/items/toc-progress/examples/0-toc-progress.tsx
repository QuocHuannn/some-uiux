"use client";

import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { TocProgress, type TocProgressItem } from "@/components/ui/some-uiux/toc-progress/toc-progress";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "TOC Progress";

const ITEMS: TocProgressItem[] = [
  { id: "toc-0-before", label: "Before you set off" },
  { id: "toc-0-route", label: "The route, day by day" },
  { id: "toc-0-day1", label: "Harbour to the lighthouse", level: 2 },
  { id: "toc-0-day2", label: "Along the cliff path", level: 2 },
  { id: "toc-0-tides", label: "Reading the tide table", level: 3 },
  { id: "toc-0-day3", label: "Dunes and the evening ferry", level: 2 },
  { id: "toc-0-pack", label: "What to pack" },
  { id: "toc-0-layers", label: "Layers for wind and rain", level: 2 },
  { id: "toc-0-water", label: "Food and water", level: 2 },
  { id: "toc-0-weather", label: "If the weather turns" },
];

const P = ({ children }: { children: ReactNode }) => <p className="mt-2.5 text-[13.5px] leading-[22px] text-muted-foreground">{children}</p>;
const H2 = ({ id, children }: { id: string; children: ReactNode }) => (
  <h2 id={id} className="mt-9 text-[16px] font-semibold tracking-tight text-foreground first:mt-0">
    {children}
  </h2>
);
const H3 = ({ id, children }: { id: string; children: ReactNode }) => (
  <h3 id={id} className="mt-6 text-[14px] font-semibold text-foreground">
    {children}
  </h3>
);
const H4 = ({ id, children }: { id: string; children: ReactNode }) => (
  <h4 id={id} className="mt-5 text-[13.5px] font-medium text-foreground">
    {children}
  </h4>
);

const WIDE = "(min-width: 720px)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

export default function TocProgressExample() {
  const article = useRef<HTMLDivElement>(null);
  const [timeLeft, setTimeLeft] = useState("on");
  const [layout, setLayout] = useState("beside");
  const wide = useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => true);
  const beside = wide && layout === "beside";

  const toc = <TocProgress items={ITEMS} scrollContainer={article} showTimeLeft={timeLeft === "on"} collapsible={!beside} readingTime={7} />;

  return (
    <>
      <div className="mx-auto w-full max-w-[820px] px-4 py-8">
        <div className={beside ? "grid grid-cols-[220px_minmax(0,1fr)] items-start gap-5" : "grid gap-3"}>
          <div className="rounded-[12px] border border-border bg-card px-4 py-3">{toc}</div>
          <div
            ref={article}
            role="region"
            aria-label="Coastal walk guide"
            tabIndex={0}
            className="h-[460px] overflow-y-auto overscroll-contain rounded-[12px] border border-border bg-card px-5 py-6 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid sm:px-7"
          >
            <article>
              <p className="text-[12px] text-muted-foreground">Trail notes · 42 km over three days</p>
              <h1 className="mt-1 text-[20px] leading-7 font-semibold tracking-tight text-foreground">Walking the north coast in three easy days</h1>
              <div className="mt-6 border-t border-border pt-6">
                <H2 id="toc-0-before">Before you set off</H2>
                <P>The walk links three villages along a quiet stretch of coast, with an inn at the end of each day and a ferry back to the start. Nothing on it is technical, but two sections cross open headland where there is no shelter for an hour or more.</P>
                <P>Book the inns early in summer; each has fewer than ten rooms. Leave a note of your plan with whoever runs the first one, and tell them when you reach the last.</P>

                <H2 id="toc-0-route">The route, day by day</H2>
                <P>Days are kept short on purpose, between twelve and sixteen kilometres, so there is time for a long lunch and a swim. Waymarks are white arrows on a blue disc and appear at every junction.</P>
                <H3 id="toc-0-day1">Harbour to the lighthouse</H3>
                <P>Leave the harbour by the slipway and follow the sea wall east. After the boatyard the path climbs gently through gorse to the coastguard cottages, then runs level all the way to the lighthouse.</P>
                <P>The lighthouse café closes at four. If you arrive later, the inn below it serves food from six.</P>
                <H3 id="toc-0-day2">Along the cliff path</H3>
                <P>The second day is the longest and the most beautiful. The path keeps close to the edge for most of the morning, dropping twice to small coves where seals haul out at low water.</P>
                <H4 id="toc-0-tides">Reading the tide table</H4>
                <P>The beach crossing at the second cove is only open for about three hours either side of low tide. Check the table posted at the lighthouse and plan to reach the cove on a falling tide; the inland detour adds forty minutes.</P>
                <H3 id="toc-0-day3">Dunes and the evening ferry</H3>
                <P>The last day leaves the cliffs for a long sweep of dunes. Keep to the marked boardwalk where it exists, as the dunes are nesting ground in spring. The ferry back leaves the jetty at half past five and takes cash only.</P>

                <H2 id="toc-0-pack">What to pack</H2>
                <P>Your bags can travel between inns by taxi for a small fee, so you only need to carry what you want during the day.</P>
                <H3 id="toc-0-layers">Layers for wind and rain</H3>
                <P>Even in August the headlands can be cold in a westerly. Bring a warm layer and a waterproof shell, and a hat that will stay on in a breeze.</P>
                <H3 id="toc-0-water">Food and water</H3>
                <P>There is a tap at the lighthouse and another at the dune car park, nothing in between. Carry at least a litre and a half on the second day, and lunch from the inn if you order it the night before.</P>

                <H2 id="toc-0-weather">If the weather turns</H2>
                <P>A bus runs along the coast road twice a day and stops at each village, so any day can be cut short. On the cliff section, turn inland at any of the three signed stiles to reach the road within twenty minutes.</P>
                <P>Fog comes in fast here. If you lose sight of the waymarks, stay on the path you are on and wait; it usually lifts within the hour.</P>
              </div>
            </article>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Time left">
            <SegmentedControl
              aria-label="Time left"
              size="sm"
              value={timeLeft}
              onValueChange={setTimeLeft}
              options={[
                { value: "on", label: "On" },
                { value: "off", label: "Off" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Layout">
            <SegmentedControl
              aria-label="Layout"
              size="sm"
              value={layout}
              onValueChange={setLayout}
              options={[
                { value: "beside", label: "Beside" },
                { value: "above", label: "Above, folding" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
