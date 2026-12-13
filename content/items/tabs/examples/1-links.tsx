"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";

export const title = "Links";

const ROUTES = [
  { value: "issues", label: "Issues", href: "#issues" },
  { value: "board", label: "Board", href: "#board" },
  { value: "docs", label: "Docs", href: "#docs", badge: 6 },
];

export default function LinksExample() {
  const [route, setRoute] = useState("issues");
  return (
    <div className="flex flex-col gap-[11px] pt-2 pb-2">
      <Tabs links value={route} onValueChange={setRoute}>
        <TabsList aria-label="Project">
          {ROUTES.map((r) => (
            <TabsTrigger
              key={r.value}
              value={r.value}
              href={r.href}
              badge={r.badge}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey) return;
                e.preventDefault();
              }}
            >
              {r.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <p className="text-[13px] text-muted-foreground">Each tab is an &lt;a href&gt;. Hold Ctrl or Cmd and click to open it in a new tab; a plain click is routed here.</p>
    </div>
  );
}
