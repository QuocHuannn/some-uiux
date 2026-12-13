"use client";

import { AgentTree } from "@/components/ui/some-uiux/agent-tree/agent-tree";
import { NOW, staticTree } from "../data";

export const title = "Fold finished branches";

const nodes = [staticTree()];

export default function FoldFinishedExample() {
  return <AgentTree title="Pricing page" nodes={nodes} now={NOW} foldFinished />;
}
