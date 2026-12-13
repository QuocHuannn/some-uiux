"use client";

import { FooterWordmark } from "@/components/ui/some-uiux/blocks/marketing/footer-wordmark";

export const title = "Footer Wordmark";

const noNav = (_href: string, e: { preventDefault: () => void }) => e.preventDefault();

export default function FooterWordmarkExample() {
  return (
    <div className="overflow-hidden rounded-2xl border">
    <FooterWordmark
      word="Lumen"
      tagline="Quiet software for loud teams."
      links={[{ label: "Product", href: "#product" }, { label: "Pricing", href: "#pricing" }, { label: "Docs", href: "#docs" }, { label: "Changelog", href: "#changelog" }, { label: "Contact", href: "#contact" }]}
      socials={[{ label: "Forge", href: "#forge" }, { label: "X", href: "#x" }, { label: "Newsletter archive", href: "#archive" }]}
      copyright="© 2026 Lumen Labs"
      legal={[{ label: "Privacy", href: "#privacy" }, { label: "Terms", href: "#terms" }, { label: "Cookies", href: "#cookies" }]}
      onNavigate={noNav}
      className="border-t-0"
    />
    </div>
  );
}
