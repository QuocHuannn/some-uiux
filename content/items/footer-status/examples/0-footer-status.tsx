"use client";

import { FooterStatus } from "@/components/ui/some-uiux/blocks/marketing/footer-status";
import type { UptimeDay } from "@/components/ui/some-uiux/uptime-bar/uptime-bar";

export const title = "Footer Status";

const noNav = (_href: string, e: { preventDefault: () => void }) => e.preventDefault();

// Oct 16 to Nov 14, 2026: one 18-minute slowdown on Oct 28.
const UPTIME: UptimeDay[] = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 9, 16 + i));
  const date = d.toISOString().slice(0, 10);
  return date === "2026-10-28" ? { date, status: "degraded", downtimeMinutes: 18, note: "Slow builds after a deploy." } : { date, status: "up" };
});

export default function FooterStatusExample() {
  return (
    <div className="overflow-hidden rounded-2xl border">
    <FooterStatus
      brand="Lumen"
      brandLabel="Lumen"
      blurb="Notes, tasks and agents in one quiet workspace."
      status={{ state: "operational", detail: "Updated 2 min ago", href: "#status" }}
      uptime={UPTIME}
      uptimeLabel="API"
      columns={[
        { title: "Product", links: [{ label: "Features", href: "#features" }, { label: "Pricing", href: "#pricing" }, { label: "Changelog", href: "#changelog" }, { label: "Roadmap", href: "#roadmap" }] },
        { title: "Developers", links: [{ label: "Docs", href: "#docs" }, { label: "API reference", href: "#api" }, { label: "Status", href: "#status" }] },
      ]}
      socials={[{ label: "Forge", href: "#forge" }, { label: "X", href: "#x" }]}
      copyright="© 2026 Lumen Labs"
      legal={[{ label: "Privacy", href: "#privacy" }, { label: "Terms", href: "#terms" }, { label: "Cookies", href: "#cookies" }]}
      onNavigate={noNav}
      className="border-t-0"
    />
    </div>
  );
}
