"use client";

import { useEffect, useState } from "react";
import { ActivityStatus } from "@/components/ui/some-uiux/live-activity/live-activity";

export const title = "Status and time";

const icon = (path: React.ReactNode) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {path}
  </svg>
);
const BOLT = icon(<path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z" />);
const CLOCK = icon(
  <>
    <circle cx="8" cy="8" r="6" />
    <path d="M8 4.5V8l2 1.5" />
  </>,
);

export default function StatusAndTimeExample() {
  const [start, setStart] = useState<Date | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- demo state set once on mount
  useEffect(() => setStart(new Date(Date.now() - 169_000)), []);
  const t0 = new Date(0);
  return (
    <div className="flex min-h-40 flex-col items-center justify-center gap-3 py-6">
      {start && <ActivityStatus title="Release notes" leading={BOLT} state="busy" startedAt={start} detail="Reading 14 files" />}
      <ActivityStatus title="Nightly evals" leading={CLOCK} state="finished" startedAt={t0} endedAt={new Date(58 * 60_000)} detail="412 of 412 passed" />
    </div>
  );
}
