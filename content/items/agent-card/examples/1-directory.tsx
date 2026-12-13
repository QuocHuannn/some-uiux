"use client";

import { useState } from "react";
import { AgentCard, type AgentCardData, type AgentConnection } from "@/components/ui/some-uiux/agent-card/agent-card";

export const title = "A directory of agents";

const AGENTS: AgentCardData[] = [
  { name: "Release notes writer", provider: "Docs team", version: "1.0.4", description: "Turns merged pull requests into release notes in your house style.", url: "https://agents.example.com/release-notes", skills: [{ name: "Draft notes", description: "From a tag range." }], capabilities: { streaming: true } },
  { name: "Flaky test hunter", provider: "Platform", version: "0.9.0", description: "Reruns a suite, finds tests that fail at random and opens one issue per test.", url: "https://agents.example.com/flaky-tests", skills: [{ name: "Find flaky tests" }, { name: "Open issues", tags: ["writes"] }], capabilities: { streaming: false, pushNotifications: true } },
];

export default function DirectoryExample() {
  const [status, setStatus] = useState<Record<string, AgentConnection>>({ "Flaky test hunter": "connected" });
  return (
    <div className="mx-auto grid w-full max-w-[760px] grid-cols-1 gap-4 py-4 sm:grid-cols-2">
      {AGENTS.map((a) => (
        <AgentCard key={a.name} agent={a} status={status[a.name] ?? "disconnected"} onConnect={() => setStatus((s) => ({ ...s, [a.name]: "connected" }))} onDisconnect={() => setStatus((s) => ({ ...s, [a.name]: "disconnected" }))} />
      ))}
    </div>
  );
}
