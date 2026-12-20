"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { MilestoneGrid, type MilestoneItem } from "@/components/ui/some-uiux/milestone-grid/milestone-grid";
import { MilestoneUnlocked } from "@/components/ui/some-uiux/milestone-unlocked/milestone-unlocked";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Milestone Grid";
export const flush = true;

const g = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const BOWL = g("M4 11h16a8 8 0 0 1-16 0Zm4-4c0-1.5 1-2 1-3.5M12 7c0-1.5 1-2 1-3.5");
const LOAF = g("M5 19V11a4 4 0 0 1 1-7h12a4 4 0 0 1 1 7v8Zm5-11v3m4-3v3");
const KNIFE = g("M4 20 15 9l3-5-5 3L2 18Zm9-9 2 2");
const LEAF = g("M5 19c0-8 5-13 14-14 0 9-5 14-13 14Zm0 0 7-7");
const TABLE = g("M3 10h18M6 10v9m12-9v9M8 6h8");
const BASKET = g("M4 10h16l-2 9H6Zm4 0 3-6m5 6-3-6");
const SPOON = g("M14 3a3.5 4.5 0 0 1 0 9 3.5 4.5 0 0 1 0-9Zm-1 9-7 9");
const STAR = g("m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9Z");

/** A home-cooking journal, made up. */
const START: MilestoneItem[] = [
  { id: "first", name: "First dinner", icon: BOWL, tier: "bronze", earnedAt: "2026-09-02", description: "Cooked and logged your first dinner." },
  { id: "bread", name: "Bread week", icon: LOAF, tier: "gold", earnedAt: "2026-11-14", description: "Baked a loaf on five days of one week." },
  { id: "host", name: "Sunday host", icon: TABLE, tier: "accent", earnedAt: "2026-12-06", description: "Cooked for four or more people." },
  { id: "cuisines", name: "Five kitchens", icon: STAR, tier: "silver", earnedAt: "2026-10-21", description: "Cooked dishes from five different cuisines." },
  { id: "knife", name: "Knife skills", icon: KNIFE, tier: "silver", progress: { value: 7, goal: 8, unit: "lessons" }, description: "Finish the eight short knife lessons." },
  { id: "fifty", name: "Fifty dinners", icon: SPOON, tier: "gold", progress: { value: 37, goal: 50, unit: "dinners" }, description: "Log fifty home-cooked dinners." },
  { id: "spice", name: "Spice shelf", icon: LEAF, tier: "bronze", progress: { value: 9, goal: 12, unit: "spices" }, description: "Cook with twelve different spices." },
  { id: "market", name: "Market morning", icon: BASKET, tier: "bronze", progress: { value: 0, goal: 4, unit: "visits" }, description: "Shop at a local market four times." },
  { id: "secret", name: "Night owl", icon: STAR, tier: "accent", secret: true, description: "Bake something after midnight." },
];

export default function MilestoneGridExample() {
  const [items, setItems] = useState(START);
  const [selected, setSelected] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState<MilestoneItem | null>(null);
  const pick = items.find((m) => m.id === selected) ?? null;
  const knife = items.find((m) => m.id === "knife")!;

  const finishLesson = () => {
    if (knife.earnedAt || !knife.progress) return;
    const value = knife.progress.value + 1;
    const next: MilestoneItem = { ...knife, progress: { ...knife.progress, value }, earnedAt: value >= knife.progress.goal ? new Date().toISOString() : undefined };
    setItems((list) => list.map((m) => (m.id === "knife" ? next : m)));
    if (next.earnedAt) setUnlocked(next);
  };

  return (
    <div className="mx-auto grid w-full max-w-[600px] gap-3 px-4 py-8">
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <MilestoneGrid label="Kitchen milestones" milestones={items} onSelect={(m) => setSelected((s) => (s === m.id ? null : m.id))} selectedId={selected ?? undefined} />
        <div className="mt-3 min-h-[60px] rounded-lg bg-muted/60 px-3 py-2.5 text-[12.5px]">
          {pick ? (
            <>
              <p className="font-medium">{pick.secret && !pick.earnedAt ? "Hidden milestone" : pick.name}</p>
              <p className="mt-0.5 text-muted-foreground">{pick.secret && !pick.earnedAt ? "This one is a surprise. Keep cooking." : pick.description}</p>
            </>
          ) : (
            <p className="text-muted-foreground">Pick a medal to see what it marks.</p>
          )}
        </div>
      </div>
      <MilestoneUnlocked open={!!unlocked} onOpenChange={(o) => !o && setUnlocked(null)} milestone={{ name: unlocked?.name ?? "", icon: unlocked?.icon ?? KNIFE, tier: unlocked?.tier, description: unlocked?.description }} next="Next: Fifty dinners" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Knife lessons">
            {/* aria-disabled, not disabled: the dialog hands focus back to this button when it closes. */}
            <Button size="sm" variant="secondary" onClick={finishLesson} aria-disabled={!!knife.earnedAt || undefined}>
              {knife.earnedAt ? "All lessons done" : `Finish lesson ${knife.progress!.value + 1}`}
            </Button>
          </PanelRow>
          <PanelRow label="Reset">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setItems(START);
                setSelected(null);
              }}
            >
              Start over
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
