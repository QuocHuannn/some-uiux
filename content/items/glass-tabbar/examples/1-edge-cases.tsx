"use client";

import { useState, type ReactNode } from "react";
import { Bell, CalendarDays, ChartLine, House, Inbox, MessageCircle, PenLine, Settings } from "lucide-react";
import { GlassTabBar } from "@/components/ui/some-uiux/glass-tabbar/glass-tabbar";

export const title = "Edge cases";
export const flush = true;

function Stage({ title, note, children, image }: { title: string; note: string; children: ReactNode; image: string }) {
  return (
    <section className="grid gap-2">
      <div>
        <h3 className="text-[13px] font-semibold">{title}</h3>
        <p className="text-[12.5px] text-muted-foreground">{note}</p>
      </div>
      <div className="relative isolate h-40 overflow-hidden rounded-[22px] shadow-[0_0_0_1px_var(--border)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
        {children}
      </div>
    </section>
  );
}

export default function GlassTabBarEdgeCases() {
  const [a, setA] = useState("compose");
  const [b, setB] = useState("today");
  const [c, setC] = useState("inbox");

  return (
    <div className="mx-auto grid w-full max-w-[600px] gap-8 px-3 py-8 sm:px-6">
      <Stage title="Five tabs, the action chosen, long labels and big counts" note="With the action chosen the lens steps aside. Labels are cut with an ellipsis; counts over 99 read 99+." image="/demo/workspace/market-stalls.webp">
        <GlassTabBar
          className="absolute inset-x-0 bottom-3"
          label="Workspace"
          collapseOnScroll={false}
          value={a}
          onValueChange={setA}
          items={[
            { value: "home", label: "Home", icon: <House /> },
            { value: "inbox", label: "Shared inbox", icon: <Inbox />, badge: 240, badgeLabel: "240 unread" },
            { value: "threads", label: "Conversations", icon: <MessageCircle />, badge: 7 },
            { value: "alerts", label: "Notifications", icon: <Bell /> },
            { value: "settings", label: "Settings", icon: <Settings /> },
          ]}
          action={{ value: "compose", label: "Compose", icon: <PenLine /> }}
        />
      </Stage>
      <Stage title="Three tabs, no action" note="The bar fits its tabs and centres itself." image="/demo/workspace/harbour-morning.webp">
        <GlassTabBar
          className="absolute inset-x-0 bottom-3"
          label="Planner"
          collapseOnScroll={false}
          value={b}
          onValueChange={setB}
          items={[
            { value: "today", label: "Today", icon: <CalendarDays /> },
            { value: "stats", label: "Stats", icon: <ChartLine /> },
            { value: "settings", label: "Settings", icon: <Settings /> },
          ]}
        />
      </Stage>
      <Stage title="Starts compact" note="Choosing a tab grows the bar again." image="/demo/workspace/bridge-dusk.webp">
        <GlassTabBar
          className="absolute inset-x-0 bottom-3"
          label="Reader"
          collapseOnScroll={false}
          defaultCompact
          value={c}
          onValueChange={setC}
          items={[
            { value: "home", label: "Home", icon: <House /> },
            { value: "inbox", label: "Inbox", icon: <Inbox />, badge: 2 },
            { value: "settings", label: "Settings", icon: <Settings /> },
          ]}
        />
      </Stage>
    </div>
  );
}
