"use client";

import { useState } from "react";
import { PillPicker } from "@/components/ui/some-uiux/pill-picker";

export const title = "Dates";
export const flush = true;

const CalendarIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden className="size-3.5">
    <rect x="2.5" y="3.5" width="11" height="10" rx="2" />
    <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" />
  </svg>
);

// A fixed "today" so the static page renders the same on every visit (no hydration mismatch).
const NOW = new Date(2026, 11, 14);

export default function DatesExample() {
  const [due, setDue] = useState<Date | null>(() => {
    const d = new Date(NOW);
    d.setDate(d.getDate() - 3);
    return d;
  });
  const [review, setReview] = useState<Date | null>(null);
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 px-4 py-12">
      <PillPicker kind="date" label="Due date" value={due} onChange={setDue} lateIsWarning now={NOW} icon={<CalendarIcon />} />
      <PillPicker kind="date" label="Review date" emptyText="Review on" value={review} onChange={setReview} now={NOW} icon={<CalendarIcon />} />
    </div>
  );
}
