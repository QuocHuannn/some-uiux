"use client";

import { useState } from "react";
import { SwipeDeck, SwipeDeckProfileCard, type SwipeItem } from "@/components/ui/some-uiux/swipe-deck/swipe-deck";

export const title = "Swipe deck";
export const flush = true;

interface Lead extends SwipeItem {
  role: string;
  company: string;
  tint: string;
  avatar: string;
  reason: string;
  tags: string[];
}

const LEADS: Lead[] = [
  { id: "maya", title: "Maya Okafor", role: "Head of Data", company: "Quillstone", tint: "rgb(244, 63, 94)", avatar: "/demo/agents/maya-okafor.svg", reason: "Match 92%", tags: ["Hiring 4 engineers", "Uses dbt"] },
  { id: "theo", title: "Theo Lindqvist", role: "VP Engineering", company: "Oakhaven Freight", tint: "rgb(14, 165, 233)", avatar: "/demo/agents/theo-lindqvist.svg", reason: "Match 88%", tags: ["Series B", "Opened 3 emails"] },
  { id: "priya", title: "Priya Nair", role: "Platform lead", company: "Tessalight", tint: "rgb(16, 185, 129)", avatar: "/demo/agents/priya-nair.svg", reason: "Match 85%", tags: ["Posted about evals", "EU team"] },
  { id: "sana", title: "Sana Whitfield", role: "CTO", company: "Marrowby Health", tint: "rgb(245, 158, 11)", avatar: "/demo/agents/sana-whitfield.svg", reason: "Match 81%", tags: ["New role, 2 weeks", "40 engineers"] },
  { id: "ivo", title: "Ivo Brandt", role: "Staff engineer", company: "Velloran", tint: "rgb(20, 184, 166)", avatar: "/demo/agents/ivo-brandt.svg", reason: "Match 79%", tags: ["Spoke at a meetup", "Open source"] },
];

export default function Example() {
  const [items, setItems] = useState<Lead[]>(LEADS);
  const [note, setNote] = useState("Drag the card, or use the arrow keys");

  return (
    <div className="flex flex-col items-center gap-3 px-4 py-8">
      <SwipeDeck
        label="Outreach queue"
        items={items}
        labels={{ approve: "Reach out", skip: "Pass" }}
        renderCard={(l) => <SwipeDeckProfileCard name={l.title} role={l.role} company={l.company} avatar={l.avatar} tint={l.tint} reason={l.reason} tags={l.tags} />}
        onDecide={(item, d) => {
          setItems((all) => all.filter((x) => x.id !== item.id));
          setNote(d === "approve" ? `Reaching out to ${item.title}` : `Passed on ${item.title}`);
        }}
        onUndo={(item) => {
          setItems((all) => [item, ...all]);
          setNote(`Back on top: ${item.title}`);
        }}
      />
      <p className="h-4 text-[12px] text-muted-foreground tabular-nums">{note}</p>
    </div>
  );
}
