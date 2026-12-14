"use client";

import { useEffect, useMemo } from "react";
import { AgentFleet } from "@/components/ui/some-uiux/agent-fleet/agent-fleet";
import { createFleetDemo } from "../demo";

export const title = "Grid";

export default function AgentFleetGridExample() {
  const demo = useMemo(() => createFleetDemo(), []);
  useEffect(() => {
    demo.start();
    return demo.play();
  }, [demo]);
  return <AgentFleet runs={demo.runs} layout="grid" />;
}
