"use client";

import { useState } from "react";
import { AgentLoader, type AgentPhase } from "@/components/ui/some-uiux/agent-loader/agent-loader";

export const title = "In a table row";
export const flush = true;

const ROWS: { run: string; agent: string; phase: AgentPhase; elapsed?: number }[] = [
  { run: "Refund order 4821", agent: "Billing agent", phase: "tool" },
  { run: "Summarise ticket #331", agent: "Support agent", phase: "read" },
  { run: "Release notes for 2.15", agent: "Docs agent", phase: "write" },
  { run: "Delete 3 stale branches", agent: "Release agent", phase: "wait" },
  { run: "Weekly digest", agent: "Support agent", phase: "done", elapsed: 41 },
];

export default function TableRowExample() {
  const [rows] = useState(ROWS);
  return (
    <div className="px-6 pt-8 pb-7">
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="border-b text-[12px] text-muted-foreground">
            <th className="px-3 pt-[5px] pb-1.5 font-normal">Run</th>
            <th className="px-3 pt-[5px] pb-1.5 font-normal">Agent</th>
            <th className="px-3 pt-[5px] pb-1.5 font-normal">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.run} className="border-b last:border-b-0">
              <td className="px-3 py-2.5 font-medium">{r.run}</td>
              <td className="px-3 py-2.5 text-muted-foreground">{r.agent}</td>
              <td className="px-3 py-2.5">
                <AgentLoader phase={r.phase} elapsed={r.elapsed} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
