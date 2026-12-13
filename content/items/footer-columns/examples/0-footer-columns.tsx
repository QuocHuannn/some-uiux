"use client";

import { FooterColumns } from "@/components/ui/some-uiux/blocks/marketing/footer-columns";

export const title = "Footer Columns";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const noNav = (_href: string, e: { preventDefault: () => void }) => e.preventDefault();

export default function FooterColumnsExample() {
  return (
    <div className="overflow-hidden rounded-2xl border">
    <FooterColumns
      brand="Lumen"
      brandLabel="Lumen"
      blurb="Notes, tasks and agents in one quiet workspace."
      newsletter={{ onSubscribe: async () => { await sleep(700); }, title: "Get product updates", text: "One short email a month." }}
      columns={[
        { title: "Product", links: [{ label: "Features", href: "#features" }, { label: "Pricing", href: "#pricing" }, { label: "Changelog", href: "#changelog" }, { label: "Roadmap", href: "#roadmap" }] },
        { title: "Developers", links: [{ label: "Docs", href: "#docs" }, { label: "API reference", href: "#api" }, { label: "Status", href: "#status" }] },
        { title: "Company", links: [{ label: "About", href: "#about" }, { label: "Careers", href: "#careers" }, { label: "Contact", href: "#contact" }] },
      ]}
      socials={[{ label: "Forge", href: "#forge" }, { label: "X", href: "#x" }, { label: "Newsletter archive", href: "#archive" }]}
      copyright="© 2026 Lumen Labs"
      legal={[{ label: "Privacy", href: "#privacy" }, { label: "Terms", href: "#terms" }, { label: "Cookies", href: "#cookies" }]}
      onNavigate={noNav}
      className="border-t-0"
    />
    </div>
  );
}
