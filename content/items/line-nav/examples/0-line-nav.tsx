"use client";

import { useState } from "react";
import { LineNav, type LineNavItem } from "@/components/ui/some-uiux/line-nav/line-nav";

export const title = "Line Nav";

const SECTIONS: (LineNavItem & { body: string })[] = [
  { id: "first-week", label: "Your first week", body: "Pick up your laptop at the front desk on Monday. A buddy walks you through the tools by Wednesday, and Friday ends with a short check-in." },
  { id: "hours", label: "Working hours", body: "Core hours are 10:00 to 15:00 in your own time zone. Outside them, plan your day the way that suits you and keep your calendar honest." },
  { id: "leave", label: "Leave and holidays", body: "Twenty-six days a year plus your local public holidays. Book a week or more at least a month ahead so the rota can adjust." },
  { id: "expenses", label: "Expenses", body: "Snap the receipt within seven days. Anything under 80 euros needs no approval; larger amounts go to your lead first." },
  { id: "kit", label: "Kit and equipment", body: "You get a home-office budget of 600 euros in your first year, for a chair, a screen or a better light." },
  { id: "learning", label: "Learning budget", body: "Every person has 1,200 euros a year for courses, books and one conference. Share one thing you learned at the Thursday demo." },
  { id: "security", label: "Security basics", body: "Use the password manager, turn on two-step sign-in everywhere and lock your screen when you step away." },
  { id: "leaving", label: "Leaving well", body: "Give four weeks of notice, hand over your open work in writing and return the laptop. We will throw you a lunch." },
];

export default function LineNavExample() {
  const [value, setValue] = useState("hours");
  const section = SECTIONS.find((s) => s.id === value) ?? SECTIONS[0];
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-14">
      <div className="grid w-full max-w-[640px] gap-6 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-10">
        <LineNav label="Handbook sections" items={SECTIONS} value={value} onValueChange={setValue} />
        <article aria-live="polite" className="self-start rounded-xl border border-border bg-card p-5 shadow-xs">
          <p className="text-[12px] font-medium tracking-wide text-muted-foreground uppercase">Team handbook</p>
          <h3 className="mt-1 text-[17px] font-semibold tracking-tight">{section.label}</h3>
          <p className="mt-2 text-[14px] leading-[22px] text-muted-foreground">{section.body}</p>
        </article>
      </div>
    </div>
  );
}

export const flush = true;
