"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { NewItemsPill, useNewItems } from "@/components/ui/some-uiux/new-items-pill/new-items-pill";
import { MotionStyle, RowShell } from "@/lib/some-uiux/motion";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "New Items Pill";
export const flush = true;

const WHO = ["Maren", "Tobi", "Ines", "Rafa", "Juno", "Petra", "Oskar", "Lale", "Viggo"];
const WHAT = [
  "says the upper ridge path is dry again",
  "spotted fresh rockfall below the second switchback",
  "reports the footbridge at Alder Creek reopened",
  "found the spring at the col running well",
  "warns of deep mud on the forest loop after the bend",
  "counted nine cars at the north trailhead by eight",
  "says the hut stove works; bring your own matches",
  "saw the marker posts on the plateau were repainted",
  "reports ice in the gully, crampons advised before noon",
  "notes the shortcut through the pasture is closed for lambing",
  "says the summit cairn has a new logbook",
];
const MINUTES = [2, 5, 9, 14, 20, 27, 35, 44, 52, 61, 75, 88, 96, 110];

interface Report {
  id: number;
  who: string;
  what: string;
  when: string;
  /** Arrived while the reader was at the top, so it slides in. */
  fresh?: boolean;
}

const report = (id: number, when: string, fresh = false): Report => ({ id, who: WHO[(id * 5) % WHO.length]!, what: WHAT[(id * 7) % WHAT.length]!, when, fresh });
const SEED = MINUTES.map((m, i) => report(MINUTES.length - i, `${m} min ago`));

const MODES = [
  { value: "live", label: "Live" },
  { value: "paused", label: "Paused" },
];

export default function NewItemsPillExample() {
  // The list keeps the latest 60; `received` counts every report, so arrivals still count once old ones drop off.
  const [feed, setFeed] = useState({ items: SEED, received: SEED.length });
  const items = feed.items;
  const [mode, setMode] = useState("live");
  const [marked, setMarked] = useState({ n: 0, run: 0 });
  const next = useRef(SEED.length + 1);
  const box = useRef<HTMLDivElement>(null);
  const { scrollProps, unread, pinned, jump } = useNewItems<HTMLDivElement>({ count: feed.received, startAt: 150 /* part-way down, the way a reader is when reports arrive */ });
  const pinnedNow = useRef(pinned);
  useEffect(() => {
    pinnedNow.current = pinned;
  }, [pinned]);

  const add = useCallback((n: number) => {
    const added: Report[] = [];
    for (let i = 0; i < n; i++) {
      const id = next.current++;
      // Only a report that lands in view slides in; one that lands above the reader appears without moving them.
      added.unshift(report(id, "just now", pinnedNow.current));
    }
    setFeed((f) => ({ items: [...added, ...f.items].slice(0, 60), received: f.received + n }));
  }, []);

  // A report every few seconds while live, the card is on screen and the tab is visible.
  useEffect(() => {
    if (mode !== "live") return;
    const el = box.current;
    let visible = true;
    const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([e]) => (visible = !!e?.isIntersecting));
    if (el) io?.observe(el);
    const t = setInterval(() => {
      if (visible && !document.hidden) add(1);
    }, 2800);
    return () => {
      clearInterval(t);
      io?.disconnect();
    };
  }, [mode, add]);

  useEffect(() => {
    if (!marked.n) return;
    const t = setTimeout(() => setMarked((m) => ({ ...m, n: 0 })), 1600);
    return () => clearTimeout(t);
  }, [marked]);

  return (
    <div className="mx-auto grid w-full max-w-[420px] gap-3 px-4 py-8">
      <MotionStyle />
      <div ref={box} className="relative overflow-hidden rounded-xl border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <p className="text-[13px] font-medium">Trail reports</p>
          <p className="text-[12px] text-muted-foreground">{mode === "live" ? "Live" : "Paused"}</p>
        </div>
        <div className="relative">
          <div {...scrollProps} role="region" aria-label="Trail reports, newest first" className={`h-[300px] overflow-y-auto overscroll-contain rounded-b-xl outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring`}>
            <ul className="grid py-1.5">
              {items.map((r, i) => (
                <RowShell key={r.id} row={{ entering: !!r.fresh, exiting: false }} as="li">
                  <div key={i < marked.n ? `m${marked.run}` : "u"} className={`mx-1.5 rounded-lg px-2.5 py-2 text-[12.5px] leading-5 ${i < marked.n ? "su-m-flash" : ""}`}>
                    <span className="font-medium">{r.who}</span> <span className="text-muted-foreground">{r.what}</span>
                    <span className="block text-[11.5px] text-muted-foreground">{r.when}</span>
                  </div>
                </RowShell>
              ))}
            </ul>
          </div>
          <NewItemsPill count={unread} onJump={() => setMarked((m) => ({ n: jump(), run: m.run + 1 }))} noun={(n) => (n === 1 ? "new report" : "new reports")} />
        </div>
      </div>
      <p className="text-[12.5px] text-muted-foreground">Scroll down a little: reports that arrive while you read wait above without moving the list. At the top they slide in.</p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Arrivals">
            <SegmentedControl aria-label="Arrivals" size="sm" options={MODES} value={mode} onValueChange={setMode} />
          </PanelRow>
          <PanelRow label="Add now">
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => add(1)}>
                One report
              </Button>
              <Button size="sm" variant="secondary" onClick={() => add(12)}>
                A burst of 12
              </Button>
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
