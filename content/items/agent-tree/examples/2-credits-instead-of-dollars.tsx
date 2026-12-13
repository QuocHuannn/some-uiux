"use client";

import { AgentTree } from "@/components/ui/some-uiux/agent-tree/agent-tree";
import { NOW, staticTree } from "../data";

export const title = "Credits instead of dollars";

const nodes = [staticTree()];

export default function CreditsExample() {
  return <AgentTree title="Pricing page" nodes={nodes} now={NOW} foldFinished formatSpend={(usd) => `${Math.round(usd * 1000)} credits`} />;
}
