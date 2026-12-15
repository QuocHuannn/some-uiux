"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { LiquidTabBar, liquidPanelId, liquidTabId } from "@/components/ui/some-uiux/liquid-tab-bar/liquid-tab-bar";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { TabGlyphs } from "../glyphs";

export const title = "Liquid Tab Bar";
export const flush = true;

const PANELS: Record<string, { title: string; lines: string[] }> = {
  chats: { title: "Chats", lines: ["Mina replied in Support triage", "Evals bot: retrieval v2 passed"] },
  agents: { title: "Agents", lines: ["Refund helper · running", "Release notes writer · idle", "Inbox sorter · paused"] },
  library: { title: "Library", lines: ["Refund policy answer", "Onboarding checklist", "Pricing FAQ draft"] },
  usage: { title: "Usage", lines: ["41,200 tokens today", "3 agent runs finished overnight"] },
};

export default function LiquidTabBarExample() {
  const [tab, setTab] = useState("agents");
  const [labels, setLabels] = useState<"active" | "always" | "none">("active");
  const [unread, setUnread] = useState("2");
  const panel = PANELS[tab]!;

  return (
    <div className="flex flex-col items-center gap-6 px-3 py-10 sm:px-6">
      <LiquidTabBar
        id="app-sections"
        value={tab}
        onValueChange={setTab}
        labels={labels}
        label="App sections"
        tabs={[
          { value: "agents", label: "Agents", icon: TabGlyphs.spark },
          { value: "chats", label: "Chats", icon: TabGlyphs.chat, badge: Number(unread), badgeLabel: `${unread} unread` },
          { value: "library", label: "Library", icon: TabGlyphs.folder },
          { value: "usage", label: "Usage", icon: TabGlyphs.chart },
        ]}
      />
      <section id={liquidPanelId("app-sections", tab)} role="tabpanel" aria-labelledby={liquidTabId("app-sections", tab)} className="w-full max-w-[340px] rounded-[14px] bg-card p-4 shadow-[0_0_0_1px_var(--border)]">
        <h3 className="text-[13.5px] font-semibold">{panel.title}</h3>
        <ul className="mt-2 grid gap-1.5 text-[13px] text-muted-foreground">
          {panel.lines.map((l) => (
            <li key={l} className="truncate">
              {l}
            </li>
          ))}
        </ul>
      </section>

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Labels">
            <SegmentedControl
              aria-label="Labels"
              size="sm"
              value={labels}
              onValueChange={(v) => setLabels(v as "active" | "always" | "none")}
              options={[
                { value: "active", label: "Chosen tab" },
                { value: "always", label: "Every tab" },
                { value: "none", label: "Icons only" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Unread">
            <SegmentedControl
              aria-label="Unread"
              size="sm"
              value={unread}
              onValueChange={setUnread}
              options={[
                { value: "0", label: "None" },
                { value: "2", label: "2" },
                { value: "14", label: "14" },
                { value: "250", label: "250" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
