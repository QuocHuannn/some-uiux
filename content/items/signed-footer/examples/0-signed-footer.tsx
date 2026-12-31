"use client";

import { SignedFooter } from "@/components/ui/some-uiux/signed-footer/signed-footer";

export const title = "Signed Footer";

const noNav = (_href: string, e: { preventDefault: () => void }) => e.preventDefault();

export default function Example() {
  return (
    <div className="overflow-hidden rounded-2xl border">
      <SignedFooter
        name="Halden & Rye"
        href="#top"
        columns={[
          {
            title: "Furniture",
            links: [
              { label: "Chairs", href: "#chairs" },
              { label: "Tables", href: "#tables" },
              { label: "Made to measure", href: "#measure" },
            ],
          },
          {
            title: "Care",
            links: [
              { label: "Book a repair", href: "#repair" },
              { label: "Oils and wax", href: "#oil" },
              { label: "Spare parts", href: "#parts" },
            ],
          },
          {
            title: "Workshop",
            links: [
              { label: "Visit us", href: "#visit" },
              { label: "Who makes what", href: "#people" },
              { label: "Our wood", href: "#wood" },
            ],
          },
        ]}
        copyright="© 2026 Halden & Rye"
        legal={[
          { label: "Privacy", href: "#privacy" },
          { label: "Terms", href: "#terms" },
          { label: "Returns", href: "#returns" },
        ]}
        onNavigate={noNav}
        className="border-t-0 [--su-ink:var(--chart-1)]"
      />
    </div>
  );
}
