"use client";

import { FooterMinimal } from "@/components/ui/some-uiux/blocks/marketing/footer-minimal";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Footer Minimal";

const noNav = (_href: string, e: { preventDefault: () => void }) => e.preventDefault();

export default function FooterMinimalExample() {
  return (
    <div className="overflow-hidden rounded-2xl border bg-background">
      <div className="px-4 py-[95px] sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 rounded-2xl border bg-card px-6 py-16 text-center">
          <h2 className="text-4xl leading-tight font-semibold">Ready when you are</h2>
          <p className="text-[16px] text-muted-foreground">Start free, no card needed.</p>
          <Button size="lg" className="mt-5">Get started</Button>
        </div>
      </div>
      <FooterMinimal
        brand="Lumen"
        brandLabel="Lumen"
        links={[{ label: "Product", href: "#product" }, { label: "Pricing", href: "#pricing" }, { label: "Docs", href: "#docs" }, { label: "Changelog", href: "#changelog" }]}
        copyright="© 2026 Lumen Labs"
        onNavigate={noNav}
      />
    </div>
  );
}
