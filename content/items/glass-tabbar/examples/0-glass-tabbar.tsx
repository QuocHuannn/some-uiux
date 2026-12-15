"use client";

import { useRef, useState } from "react";
import { CircleUser, Inbox, ListChecks, MapPin, Newspaper, PenLine } from "lucide-react";
import { GlassTabBar } from "@/components/ui/some-uiux/glass-tabbar/glass-tabbar";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Glass Tab Bar";
export const flush = true;

const FEED = [
  { src: "/demo/workspace/harbour-morning.webp", title: "Harbour at first light", meta: "Saved by 214 people" },
  { src: "/demo/workspace/market-stalls.webp", title: "Night market, stall 12", meta: "Street food · 1.2 km" },
  { src: "/demo/workspace/bridge-dusk.webp", title: "The old bridge walk", meta: "Loop · 4.6 km" },
  { src: "/demo/workspace/window-light.webp", title: "Reading room by the window", meta: "Quiet · open till 22:00" },
  { src: "/demo/workspace/kitchen-table.webp", title: "Sunday table, shared plates", meta: "Recipe · 40 min" },
  { src: "/demo/workspace/team-offsite.webp", title: "Offsite in the hills", meta: "Group trip · 3 days" },
];

const TITLES: Record<string, string> = { feed: "Your feed", nearby: "Nearby", lists: "Lists", inbox: "Inbox", you: "You", compose: "New post" };

export default function GlassTabBarExample() {
  const scroller = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState("feed");
  const [compact, setCompact] = useState(false);
  const [withAction, setWithAction] = useState(true);
  const [collapse, setCollapse] = useState(true);
  const [saved, setSaved] = useState("3");

  return (
    <>
      <div className="flex justify-center px-3 py-8 sm:px-6">
        <div className="relative isolate h-[36rem] w-full max-w-[26rem] overflow-hidden rounded-[28px] bg-background shadow-[0_0_0_1px_var(--border)]">
          <div ref={scroller} tabIndex={0} role="region" aria-label="Feed" className="h-full overflow-y-auto overscroll-contain px-3 pt-4 pb-28 outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
            <h3 className="px-1 pb-3 text-[20px] font-semibold tracking-tight">{TITLES[tab]}</h3>
            <ul className="grid gap-3">
              {FEED.map((f) => (
                <li key={f.title} className="overflow-hidden rounded-[18px] bg-card shadow-[0_0_0_1px_var(--border)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.src} alt="" className="aspect-[16/10] w-full object-cover" />
                  <div className="px-3 py-2.5">
                    <p className="text-[14px] font-medium">{f.title}</p>
                    <p className="text-[12.5px] text-muted-foreground">{f.meta}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <GlassTabBar
            className="absolute inset-x-0 bottom-4"
            label="Main"
            value={tab}
            onValueChange={setTab}
            compact={compact}
            onCompactChange={setCompact}
            collapseOnScroll={collapse}
            scrollRef={scroller}
            items={[
              { value: "feed", label: "Feed", icon: <Newspaper /> },
              { value: "nearby", label: "Nearby", icon: <MapPin /> },
              { value: "lists", label: "Lists", icon: <ListChecks /> },
              { value: "inbox", label: "Inbox", icon: <Inbox />, badge: Number(saved), badgeLabel: `${saved} unread` },
              { value: "you", label: "You", icon: <CircleUser /> },
            ]}
            action={withAction ? { value: "compose", label: "New post", icon: <PenLine /> } : undefined}
          />
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {compact ? "Tab bar compact" : "Tab bar full size"}
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Compose action">
            <Switch checked={withAction} onCheckedChange={setWithAction} aria-label="Compose action" />
          </PanelRow>
          <PanelRow label="Shrink on scroll">
            <Switch checked={collapse} onCheckedChange={setCollapse} aria-label="Shrink on scroll" />
          </PanelRow>
          <PanelRow label="Compact">
            <Switch checked={compact} onCheckedChange={setCompact} aria-label="Compact" />
          </PanelRow>
          <PanelRow label="Inbox badge">
            <SegmentedControl
              aria-label="Inbox badge"
              size="sm"
              value={saved}
              onValueChange={setSaved}
              options={[
                { value: "0", label: "None" },
                { value: "3", label: "3" },
                { value: "128", label: "128" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
