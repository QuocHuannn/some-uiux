"use client";

import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { LiveActivity, type ActivityState } from "@/components/ui/some-uiux/live-activity/live-activity";
import { toolIcon } from "@/lib/some-uiux/icons/tool-icons";

export const title = "Pills and cards";

const SEARCH = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </svg>
);
const SHIELD = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
    <path d="M9 12l2.2 2.2L15.5 10" />
  </svg>
);

const PILLS: { title: string; agent: string; hue: string; icon: ReactNode; value: string; state: ActivityState }[] = [
  { title: "Researcher", agent: "researcher", hue: "#6366f1", icon: SEARCH, value: "2m", state: "busy" },
  { title: "Waiting on you", agent: "triage-bot", hue: "#f59e0b", icon: toolIcon("Huddle"), value: "", state: "blocked" },
  { title: "Done", agent: "release-notes", hue: "#10b981", icon: toolIcon("Pagebook"), value: "$0.18", state: "finished" },
  { title: "Evals", agent: "evals-nightly", hue: "#ef4444", icon: toolIcon("Forge"), value: "3 failed", state: "failed" },
  { title: "Checker", agent: "checker", hue: "#94a3b8", icon: SHIELD, value: "idle", state: "idle" },
];

export default function PillsExample() {
  return (
    <div className="flex min-h-40 flex-wrap items-center justify-center gap-3 py-8">
      {PILLS.map((p) => (
        <LiveActivity key={p.title} compact tone="surface" title={p.title} leading={<Avatar label={p.agent} icon={p.icon} hue={p.hue} shape="circle" size="sm" />} trailing={p.value || undefined} state={p.state} />
      ))}
    </div>
  );
}
