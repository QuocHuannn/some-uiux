"use client";

import type { CSSProperties } from "react";
import { ReasoningTree, type ReasoningThought } from "@/components/ui/some-uiux/reasoning-tree/reasoning-tree";

export const title = "Trip planner";

const THOUGHTS: ReasoningThought[] = [
  { label: "Night train", text: "Take the sleeper train and arrive at 07:10.", children: [
    { label: "Book a cabin", children: [{ label: "Two-berth cabin" }, { label: "Six-berth couchette" }] },
    { label: "Seat only", children: [{ label: "Window seat" }] },
  ] },
  { label: "Early flight", text: "Fly out at 06:40 and land before nine.", children: [
    { label: "Carry-on only", children: [{ label: "Skip the bag drop" }, { label: "Pack the night before" }] },
    { label: "Check a bag" },
  ] },
  { label: "Drive overnight", children: [{ label: "Share the driving" }, { label: "Stop halfway" }] },
];

export default function ReasoningTreeTripPlanner() {
  return (
    <ReasoningTree
      className="mx-auto"
      model={null}
      title="Planning the trip"
      question="How do we reach the workshop by 9 a.m. on Monday?"
      thoughts={THOUGHTS}
      seed={21}
      defaultBeamWidth={1}
      style={{ "--su-reasoning-tree-accent": "var(--color-sky-600)" } as CSSProperties}
    />
  );
}
