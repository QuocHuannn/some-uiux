"use client";

import { useEffect, useRef, useState } from "react";
import { PresenceStack, type PresencePerson, type PresenceStatus } from "@/components/ui/some-uiux/presence-stack/presence-stack";
import { buttonClass } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Presence Stack";

const ME: PresencePerson = { id: "me", name: "Noor Haddad", status: "active", detail: "Rewriting the FAQ" };
const POOL: PresencePerson[] = [
  { id: "tf", name: "Tomás Ferreira", detail: "Reading the intro" },
  { id: "pr", name: "Priya Raman", detail: "Commenting on plan tiers" },
  { id: "ow", name: "Owen Mbeki" },
  { id: "ls", name: "Lena Sørensen", detail: "Fixing a broken link" },
  { id: "kj", name: "Kenji Arai" },
  { id: "am", name: "Amara Okafor", detail: "Checking the German copy" },
  { id: "dv", name: "Diego Villalobos" },
  { id: "hs", name: "Hana Svoboda" },
];
const STATUSES: PresenceStatus[] = ["active", "typing", "idle"];

const JoinGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <circle cx="6.5" cy="5.5" r="2.5" />
    <path d="M2 13.5c.7-2.2 2.4-3.5 4.5-3.5s3.8 1.3 4.5 3.5M12.5 5v4M10.5 7h4" />
  </svg>
);
const LeaveGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <circle cx="6.5" cy="5.5" r="2.5" />
    <path d="M2 13.5c.7-2.2 2.4-3.5 4.5-3.5s3.8 1.3 4.5 3.5M10.5 7h4" />
  </svg>
);

export default function PresenceStackExample() {
  const [people, setPeople] = useState<PresencePerson[]>([ME, { ...POOL[0]!, status: "active" }, { ...POOL[1]!, status: "idle" }, { ...POOL[2]!, status: "typing" }]);
  const [auto, setAuto] = useState(true);
  const [max, setMax] = useState("4");
  const [size, setSize] = useState<"sm" | "md" | "lg">("md");
  const turn = useRef(0);

  const join = () =>
    setPeople((list) => {
      const next = POOL.find((p) => !list.some((l) => l.id === p.id));
      // Newcomers go right after you, so the most recent stay visible before the counter.
      return next ? [list[0]!, { ...next, status: "active" }, ...list.slice(1)] : list;
    });
  const leave = () => setPeople((list) => (list.length > 1 ? list.filter((_, i) => i !== list.length - 1 - (turn.current++ % Math.max(1, list.length - 1))) : list));
  const change = () =>
    setPeople((list) => {
      if (list.length < 2) return list;
      const i = 1 + (turn.current++ % (list.length - 1));
      const p = list[i]!;
      const s = STATUSES[(STATUSES.indexOf(p.status ?? "active") + 1) % STATUSES.length]!;
      return list.map((q, j) => (j === i ? { ...q, status: s } : q));
    });

  // A gentle simulation: someone joins, leaves or changes status every few seconds. Stops while paused or hidden.
  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => {
      if (document.visibilityState === "hidden") return;
      const r = Math.random();
      if (r < 0.4) change();
      else if (r < 0.72) join();
      else leave();
    }, 2600);
    return () => clearInterval(id);
  }, [auto]);

  const others = people.length - 1;
  return (
    <>
      <div className="mx-auto flex w-full max-w-[460px] flex-col items-center gap-3 p-4 sm:p-6">
        <div className="flex w-full items-center justify-between gap-3 rounded-[14px] bg-card px-4 py-3 shadow-[0_0_0_1px_var(--border)] [--su-presence-ring:var(--card)]">
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold tracking-[-0.01em]">Pricing page rewrite</p>
            <p className="truncate text-[12.5px] text-muted-foreground">{others === 0 ? "Nobody else is editing" : `${others} editing with you`}</p>
          </div>
          <PresenceStack people={people} selfId="me" align="end" max={Number(max)} size={size} />
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" className={buttonClass("secondary", "sm")} onClick={join} disabled={people.length > POOL.length}>
            <JoinGlyph />
            Add a visitor
          </button>
          <button type="button" className={buttonClass("secondary", "sm")} onClick={leave} disabled={people.length < 2}>
            <LeaveGlyph />
            Remove a visitor
          </button>
          <button type="button" className={buttonClass("secondary", "sm")} onClick={change} disabled={people.length < 2}>
            Cycle a status
          </button>
          <button type="button" aria-pressed={!auto} className={buttonClass("secondary", "sm")} onClick={() => setAuto((a) => !a)}>
            {auto ? "Stop simulation" : "Run simulation"}
          </button>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Max">
            <SegmentedControl aria-label="Max" size="sm" value={max} onValueChange={setMax} options={[{ value: "3", label: "3" }, { value: "4", label: "4" }, { value: "6", label: "6" }]} />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "sm" | "md" | "lg")} options={[{ value: "sm", label: "Small" }, { value: "md", label: "Medium" }, { value: "lg", label: "Large" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
