"use client";

import type { ReactNode } from "react";
import { ToolLeash, type LeashTool } from "@/components/ui/some-uiux/tool-leash/tool-leash";

export const title = "As a list";
export const flush = true;

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);
const TOOLS: LeashTool[] = [
  { id: "lights", name: "Lights", note: "Every room but the nursery", icon: icon(<path d="M7.5 14.5a5.25 5.25 0 1 1 5 0M7.75 17h4.5" />) },
  { id: "heating", name: "Heating", note: "Between 17 and 22 degrees", icon: icon(<path d="M11.75 11.3V5a1.75 1.75 0 0 0-3.5 0v6.3a3.25 3.25 0 1 0 3.5 0Z" />) },
  { id: "lock", name: "Front door", note: "Locks it, cannot open it", icon: icon(<><rect x="4.5" y="8.75" width="11" height="8" rx="2" /><path d="M7 8.75V6.5a3 3 0 0 1 6 0v2.25" /></>) },
  { id: "music", name: "Music", note: "Quieter after nine", icon: icon(<><circle cx="6" cy="14.5" r="2.25" /><circle cx="14" cy="13" r="2.25" /><path d="M8.25 14.5V5l8-1.5V13" /></>) },
];

export default function AsAListExample() {
  return (
    <div className="mx-auto w-full max-w-sm px-3 py-8">
      <ToolLeash agent={{ name: "Home" }} tools={TOOLS} look="list" defaultValue={["lights", "heating", "music"]} />
    </div>
  );
}
