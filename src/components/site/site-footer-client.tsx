"use client";

import { useRouter } from "next/navigation";
import { FooterColumns } from "@/components/ui/some-uiux/blocks/marketing/footer-columns";
import type { FooterLinkColumn } from "@/components/ui/some-uiux/blocks/marketing/footer-parts";
import { ThemeToggle } from "@/components/ui/some-uiux/theme-toggle";
import { Mark } from "./brand";
import { setSiteTheme, useSiteTheme } from "./client-hooks";

/** The footer as drawn: FooterColumns with client-side navigation for site links, and the theme switch by the copyright. */
export function SiteFooterView({ columns, copyright }: { columns: FooterLinkColumn[]; copyright: string }) {
  const router = useRouter();
  const theme = useSiteTheme();
  return (
    <FooterColumns
      brand={<Mark />}
      brandHref="/"
      brandLabel="some-uiux"
      blurb="Your agent’s UI kit. React, Tailwind CSS and shadcn/ui, copied into your repo by you or your coding agent."
      columns={columns}
      onNavigate={(href, e) => {
        // Pages of this site route in place; links to a homepage section ("/#faq") and mail or other sites load as usual.
        if (!href.startsWith("/") || href.startsWith("/#") || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        router.push(href);
      }}
      copyright={
        <span className="inline-flex items-center gap-3">
          {copyright}
          <span className="inline-flex items-center gap-1.5">
            <ThemeToggle theme={theme} onThemeChange={(t) => setSiteTheme(t === "dark" ? "dark" : "light")} size="sm" className="pointer-coarse:min-h-10 pointer-coarse:min-w-10" />
            <span aria-hidden="true">{theme === "dark" ? "Dark" : "Light"}</span>
          </span>
        </span>
      }
      // Each link a 40px target on touch screens.
      className="pointer-coarse:[&_li>a]:inline-flex pointer-coarse:[&_li>a]:min-h-10 pointer-coarse:[&_li>a]:items-center pointer-coarse:[&_ul]:gap-0"
    />
  );
}
