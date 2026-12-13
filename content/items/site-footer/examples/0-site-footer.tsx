"use client";

import { useState } from "react";
import { SiteFooter } from "@/components/ui/some-uiux/blocks/site/site-footer";

export const title = "Site footer";
export const flush = true;

const link = (label: string) => ({ label, href: `#/${label.toLowerCase()}` });

export default function SiteFooterExample() {
  const [theme, setTheme] = useState<"light" | "dark" | "system">("system");
  return (
    <div onClickCapture={(e) => (e.target as Element).closest?.("a[href]") && e.preventDefault()}>
      <SiteFooter
        containerClassName="max-w-none px-6"
        brand={
          <span className="flex items-center gap-2 text-[15px] font-semibold">
            <span className="grid size-6 place-items-center rounded-md bg-foreground text-background">
              <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true">
                <path d="M8 1.5 14.5 8 8 14.5 1.5 8z" />
              </svg>
            </span>
            Northwind
          </span>
        }
        blurb="Agents your team can trust: planned, observed and reviewed."
        columns={[
          { title: "Product", links: ["Agents", "Workflows", "Evals", "Pricing"].map(link) },
          { title: "Resources", links: ["Docs", "Blog", "Changelog"].map(link) },
          { title: "Company", links: ["About", "Careers", "Contact"].map(link) },
          { title: "Legal", links: ["Privacy", "Terms", "Security"].map(link) },
        ]}
        newsletter={{ title: "Get product updates", description: "One email a month.", placeholder: "you@company.com", button: "Subscribe", onSubscribe: () => new Promise((r) => setTimeout(r, 600)) }}
        socials={[{ href: "https://github.com/northwind" }, { href: "https://x.com/northwind" }, { href: "https://discord.gg/northwind" }, { href: "https://youtube.com/@northwind" }]}
        status={{ state: "operational", href: "#/status" }}
        theme={{ value: theme, onChange: setTheme }}
        copyright="© 2026 Northwind Labs"
        legal={["Privacy", "Terms", "Cookies"].map(link)}
      />
    </div>
  );
}
