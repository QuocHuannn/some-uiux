"use client";

import { OrgChart, type OrgPerson } from "@/components/ui/some-uiux/org-chart/org-chart";

export const title = "Who to ask, as a list";
export const flush = true;

const CLUB: OrgPerson = {
  id: "chair",
  name: "Bruno Costa",
  title: "Chair",
  phone: "+351 21 555 0172",
  reports: [
    { id: "juniors", name: "Freya Holm", title: "Juniors", phone: "+351 21 555 0119", reports: [
      { id: "u9", name: "Ada Park", title: "Under 9, Tuesdays at 17:00" },
      { id: "u12", name: "Chidi Okafor", title: "Under 12, Wednesdays at 17:30" },
      { id: "u15", name: "Open post", title: "Under 15, two evenings a week", vacant: true },
    ] },
    { id: "matches", name: "Dana Weiss", title: "Matches and referees", email: "matches@harbourfc.example" },
    { id: "ground", name: "Rafael Pinto", title: "Ground and kit", phone: "+351 21 555 0126", reports: [{ id: "bar", name: "Teresa Pinto", title: "Clubhouse and Sunday lunch" }] },
  ],
};

export default function WhoToAskExample() {
  return (
    <div className="mx-auto w-full max-w-md p-3 sm:py-8">
      <h3 className="mb-3 px-1 text-[17px] font-semibold tracking-[-0.01em]">Harbour FC: who to ask</h3>
      <OrgChart root={CLUB} label="Harbour FC volunteers" view="list" defaultDepth={1} height={420} />
    </div>
  );
}
