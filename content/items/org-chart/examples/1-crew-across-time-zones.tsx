"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { OrgChart, type OrgPerson } from "@/components/ui/some-uiux/org-chart/org-chart";

export const title = "Crew across time zones";
export const flush = true;

const CREW: OrgPerson = {
  id: "mara",
  name: "Mara Lindqvist",
  title: "Expedition lead",
  avatar: "/demo/avatars/mara-lindqvist.svg",
  location: "Tromsø",
  timeZone: "Europe/Oslo",
  email: "mara@northline.example",
  reports: [
    { id: "leo", name: "Leo Duarte", title: "Ship and crew", avatar: "/demo/avatars/leo-duarte.svg", location: "Punta Arenas", timeZone: "America/Punta_Arenas", phone: "+56 61 555 0140", reports: [
      { id: "kele", name: "Kele Tapu", title: "First mate", location: "On board, Drake Passage", timeZone: "Etc/GMT+3" },
      { id: "ines", name: "Inês Moura", title: "Engineer", location: "Punta Arenas", timeZone: "America/Punta_Arenas" },
    ] },
    { id: "priya", name: "Priya Raman", title: "Science", avatar: "/demo/avatars/priya-raman.svg", location: "Hobart", timeZone: "Australia/Hobart", email: "priya@northline.example", reports: [
      { id: "wen", name: "Wen Zhao", title: "Ice cores", location: "Hobart", timeZone: "Australia/Hobart" },
      { id: "diver", name: "Open place", title: "Research diver", vacant: true },
    ] },
    { id: "hugo", name: "Hugo Salas", title: "Food and medical", location: "Ushuaia", timeZone: "America/Argentina/Ushuaia", phone: "+54 2901 555 017" },
  ],
};

export default function CrewExample() {
  const [asked, setAsked] = useState<string[]>([]);
  return (
    <div className="mx-auto w-full max-w-5xl p-3 sm:p-6">
      <OrgChart
        root={CREW}
        label="Expedition crew"
        defaultSelected="priya"
        height={500}
        locale="en-GB"
        renderExtra={(who) =>
          who.vacant ? (
            <p className="text-[13px] leading-relaxed text-pretty text-muted-foreground">We sail on 9 January. Know somebody with a cold-water licence? Tell Priya.</p>
          ) : (
            <Button variant="secondary" className="w-full" aria-pressed={asked.includes(who.id)} onClick={() => setAsked((a) => (a.includes(who.id) ? a.filter((x) => x !== who.id) : [...a, who.id]))}>
              {asked.includes(who.id) ? "On Friday’s call" : "Add to Friday’s call"}
            </Button>
          )
        }
      />
    </div>
  );
}
