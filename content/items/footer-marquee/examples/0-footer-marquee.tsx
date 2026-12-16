"use client";

import { FooterMarquee } from "@/components/ui/some-uiux/footer-marquee/footer-marquee";

export const title = "Footer Marquee";

const noNav = (_href: string, e: { preventDefault: () => void }) => e.preventDefault();

export default function FooterMarqueeExample() {
  return (
    <div className="overflow-hidden rounded-2xl border">
      <FooterMarquee onNavigate={noNav} className="border-t-0" />
    </div>
  );
}
