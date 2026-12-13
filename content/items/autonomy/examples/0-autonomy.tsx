"use client";

import { useState } from "react";
import { AutonomyDial, PermissionRequest, type AutonomyTool } from "@/components/ui/some-uiux/autonomy/autonomy";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Autonomy & Permissions";

/** A square letter tile for a product without a logo. The letter is drawn by CSS, not page text, so it is not read into the name of the row that shows it. */
const Mono = ({ letter, bg }: { letter: string; bg: string }) => (
  <span aria-hidden="true" data-letter={letter} className="grid size-full place-items-center rounded-[4px] text-[10px] leading-none font-semibold text-white before:content-[attr(data-letter)]" style={{ background: bg }} />
);

const TOOLS: AutonomyTool[] = [
  { id: "search", label: "Web search", risk: "low", description: "Reads public pages" },
  { id: "forge", label: "Forge", risk: "medium", description: "Opens pull requests", icon: <Mono letter="F" bg="#1f2937" /> },
  { id: "shell", label: "Shell", risk: "high", description: "Runs commands in the repo" },
  { id: "huddle", label: "Huddle", risk: "medium", description: "Posts to channels", icon: <Mono letter="H" bg="#7c3aed" /> },
  { id: "paylane", label: "Paylane", risk: "high", description: "Creates refunds", autonomy: "ask", icon: <Mono letter="P" bg="#0f766e" /> },
];

export default function AutonomyExample() {
  const [round, setRound] = useState(0);
  return (
    <>
      <div className="grid gap-6 py-2 lg:grid-cols-2">
        <AutonomyDial defaultValue="risky" tools={TOOLS} />
        <div className="flex flex-col gap-3">
          <span className="text-[12.5px] text-muted-foreground">Click a card, then Enter allows, Esc denies, 1–3 pick how long.</span>
          <PermissionRequest
            key={`a${round}`}
            agent={{ name: "Coder", model: "Nova 5", icon: <Mono letter="N" bg="#0f766e" /> }}
            tool={{ name: "Shell" }}
            reason="Tests pass locally; pushing the branch so CI can run."
            cwd="~/acme/pricing"
            command="pnpm test --filter pricing && git push origin chart-fix"
            risk="medium"
          />
          <PermissionRequest
            key={`b${round}`}
            agent={{ name: "Ops", model: "Atlas 5", icon: <Mono letter="A" bg="#c2410c" /> }}
            tool={{ name: "Shell" }}
            reason="Clearing build output and restarting the API after the config change."
            cwd="~/acme/infra"
            command={"rm -rf ./dist ./coverage\nkubectl rollout restart deployment/pricing-api -n prod"}
            risk="high"
            riskNote="Restarts a production deployment."
            scopes={["once", "session"]}
          />
        </div>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button variant="secondary" size="sm" onClick={() => setRound((r) => r + 1)}>
            Ask again
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
