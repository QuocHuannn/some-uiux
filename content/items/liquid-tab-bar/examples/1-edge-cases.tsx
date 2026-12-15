"use client";

import { useState, type ReactNode } from "react";
import { LiquidTabBar } from "@/components/ui/some-uiux/liquid-tab-bar/liquid-tab-bar";
import { TabGlyphs } from "../glyphs";

export const title = "Edge cases";
export const flush = true;

function Row({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className="grid gap-2">
      <div>
        <h3 className="text-[13px] font-semibold">{title}</h3>
        <p className="text-[12.5px] text-muted-foreground">{note}</p>
      </div>
      <div className="flex justify-center">{children}</div>
    </section>
  );
}

export default function EdgeCasesExample() {
  const [a, setA] = useState("files");
  const [b, setB] = useState("runs");
  const [c, setC] = useState("home");

  return (
    <div className="mx-auto grid w-full max-w-[560px] gap-8 px-3 py-8 sm:px-6">
      <Row title="Long labels" note="Only the chosen tab shows its name, and a long one ends in an ellipsis; screen readers still hear it in full.">
        <LiquidTabBar
          value={a}
          onValueChange={setA}
          label="Project sections"
          tabs={[
            { value: "overview", label: "Project overview", icon: TabGlyphs.home },
            { value: "files", label: "Shared files and folders", icon: TabGlyphs.folder },
            { value: "insights", label: "Usage insights", icon: TabGlyphs.chart },
            { value: "alerts", label: "Alerts", icon: TabGlyphs.bell, badge: 3, badgeLabel: "3 open alerts" },
          ]}
        />
      </Row>
      <Row title="Every label shown" note="Three short sections with their names always visible.">
        <LiquidTabBar
          value={b}
          onValueChange={setB}
          labels="always"
          label="Agent views"
          tabs={[
            { value: "runs", label: "Runs", icon: TabGlyphs.spark },
            { value: "saved", label: "Saved", icon: TabGlyphs.bookmark },
            { value: "stats", label: "Stats", icon: TabGlyphs.chart },
          ]}
        />
      </Row>
      <Row title="Icons only, many tabs, big counts" note="Seven icons; counts cap at 99+. Every tab still has its name for screen readers.">
        <LiquidTabBar
          value={c}
          onValueChange={setC}
          labels="none"
          label="Main sections"
          tabs={[
            { value: "home", label: "Home", icon: TabGlyphs.home },
            { value: "saved", label: "Saved", icon: TabGlyphs.bookmark },
            { value: "chat", label: "Messages", icon: TabGlyphs.chat, badge: 128, badgeLabel: "128 unread" },
            { value: "files", label: "Files", icon: TabGlyphs.folder },
            { value: "stats", label: "Stats", icon: TabGlyphs.chart },
            { value: "alerts", label: "Alerts", icon: TabGlyphs.bell, badge: 1, badgeLabel: "1 alert" },
            { value: "me", label: "Profile", icon: TabGlyphs.user },
          ]}
        />
      </Row>
    </div>
  );
}
