"use client";

import { useRouter } from "next/navigation";
import { useId, useMemo, type ReactNode } from "react";
import { SiteHeader, type NavEntry, type NavMegaItem } from "@/components/ui/some-uiux/blocks/site/site-header";
import { ThemeToggle } from "@/components/ui/some-uiux/theme-toggle";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { PicFallback, Thumb } from "@/components/landing/wall/thumb";
import { NextLink } from "@/components/docs/next-link";
import { KITS_LIVE } from "@/content/kits.generated";
import { START_HREF } from "@/lib/kit-paths";
import { AuthUserMenu } from "@/components/auth/auth-user-menu";
import { GithubIcon, Mark } from "./brand";
import { setSiteTheme, useIsMac, useSiteTheme } from "./client-hooks";
import type { NavCount, SiteCounts } from "./site-data";
import { ALL_TEMPLATES_HREF } from "./site-links";
import { preloadSearch } from "./site-search";

export { SiteSearch } from "./site-search";

export interface SiteTopBarProps {
  /** Before the logo, e.g. the docs' sidebar trigger on small screens. */
  leading?: ReactNode;
  /** The current path, for the active link. */
  currentHref: string;
  /** The kinds of template; null while they load (the Templates menu then shows its "All templates" row only). */
  templates: NavCount[] | null;
  /** The groups' page counts and the newest release's, shown beside the links in the mobile menu. */
  counts?: SiteCounts;
  onSearch: () => void;
  /** A public repository: shows the GitHub button. */
  repoUrl?: string;
  cta?: { label: string; href: string };
  /** Always show the background and hairline (the docs), not only once the page scrolls. */
  solid?: boolean;
}

/** The Templates menu's preview pane: the hovered (or focused) kind's first two templates as pictures, each a link. */
function TemplatePreview({ item, templates }: { item: NavMegaItem | undefined; templates: NavCount[] }) {
  const t = templates.find((x) => x.href === item?.href) ?? templates[0];
  const pages = t?.pages?.slice(0, 2) ?? [];
  if (!t || !pages.length) return null;
  return (
    <div className="flex h-full min-h-[344px] flex-col gap-2 p-1.5">
      <p className="px-1 text-[13px] font-medium text-foreground">{t.label}</p>
      <ul className="flex flex-col gap-2">
        {pages.map((p) => (
          <li key={p.slug}>
            <NextLink
              href={`/docs/${p.slug}`}
              data-panel-link=""
              className="group/tile block overflow-hidden rounded-[10px] border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-[box-shadow,border-color] duration-(--su-dur-fast) ease-(--su-ease-out) outline-none hover:border-[color-mix(in_srgb,var(--foreground)_22%,var(--border))] hover:shadow-[0_8px_24px_-12px_rgb(0_0_0/0.3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
            >
              {p.picture ? (
                <Thumb slug={p.slug} n={0} small fallback={<PicFallback category={t.label} shape="page" />} className="aspect-[16/10]" />
              ) : (
                <span aria-hidden="true" className="block aspect-[16/10]">
                  <PicFallback category={t.label} shape="page" />
                </span>
              )}
              <span className="block truncate border-t px-2 py-1.5 text-[12px] font-medium text-foreground/90 group-hover/tile:text-foreground">{p.title}</span>
            </NextLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The mobile menu's extra rows: the theme switch and, when there is one, the repository link the bar drops on phones. */
function DrawerExtra({ repoUrl }: { repoUrl?: string }) {
  return (
    <div className="grid gap-2">
      <ThemeRow />
      {repoUrl && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-[14px] text-muted-foreground">Source</span>
          <a
            href={repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="some-uiux on GitHub"
            className="inline-flex h-10 items-center gap-1.5 rounded-[11px] bg-muted px-3.5 text-[13.5px] font-medium text-foreground outline-none hover:bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)] focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:h-12"
          >
            <GithubIcon />
            GitHub
          </a>
        </div>
      )}
    </div>
  );
}

/** The mobile menu's theme row: Light and Dark as a two-button switch. */
function ThemeRow() {
  const theme = useSiteTheme();
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3">
      <span id={id} className="text-[14px] text-muted-foreground">
        Theme
      </span>
      <div role="group" aria-labelledby={id} className="inline-flex gap-0.5 rounded-[11px] bg-muted p-0.5">
        {(["light", "dark"] as const).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={theme === t}
            onClick={() => setSiteTheme(t)}
            className="inline-flex h-9 items-center gap-1.5 rounded-[9px] px-3 text-[13.5px] font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-[0_1px_2px_rgb(0_0_0/0.08)] pointer-coarse:h-11"
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="size-4">
              {t === "light" ? (
                <>
                  <circle cx="8" cy="8" r="2.75" />
                  <path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1 1M11.4 11.4l1 1M3.6 12.4l1-1M11.4 4.6l1-1" />
                </>
              ) : (
                <path d="M13.25 9.5A5.5 5.5 0 0 1 6.5 2.75a5.5 5.5 0 1 0 6.75 6.75z" />
              )}
            </svg>
            {t === "light" ? "Light" : "Dark"}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * The site's one header, on the homepage and in the docs, with the same right-hand group on both (search, theme, the
 * call to action), so nothing moves between them. The inline nav shows from 1024px; below that the menu button opens
 * the drawer, so the links never run into the logo or the buttons. The drawer adds each group's count, the newest
 * release's and a theme switch.
 */
export function SiteTopBar({ leading, currentHref, templates, counts, onSearch, repoUrl, cta, solid }: SiteTopBarProps) {
  const router = useRouter();
  const mac = useIsMac();
  const theme = useSiteTheme();
  const nav = useMemo<NavEntry[]>(() => {
    const total = counts?.templates ?? templates?.reduce((n, t) => n + t.count, 0);
    return [
      { label: "Components", href: "/docs/group/components", count: counts?.components },
      { label: "Blocks", href: "/docs/group/blocks", count: counts?.blocks },
      // While the categories load (the 404 page), the entry is there already with its "All templates" row, so the bar
      // does not shift when they arrive; a build with no templates has none.
      ...(templates === null || templates.length
        ? [
            {
              kind: "mega" as const,
              label: "Templates",
              count: total,
              groups: (["site", "app"] as const)
                .map((side) => ({ title: side === "site" ? "Websites" : "Apps", items: (templates ?? []).filter((t) => t.side === side).map((t) => ({ label: t.label, href: t.href, count: t.count })) }))
                .filter((g) => g.items.length),
              featured: templates?.some((t) => t.pages?.length) ? (hot: NavMegaItem | undefined) => <TemplatePreview item={hot} templates={templates} /> : undefined,
              footer: { text: "Whole sites and apps to copy and adapt.", link: { label: total ? `All templates (${total})` : "All templates", href: ALL_TEMPLATES_HREF } },
            },
          ]
        : []),
      ...(KITS_LIVE ? [{ label: "Kits", href: START_HREF }] : []),
      { label: "Flows", href: "/flows" },
      { label: "Gallery", href: "/docs/gallery" },
      { label: "What’s new", href: "/docs/whats-new", badge: counts?.new ? `${counts.new} new` : undefined },
      // Last, so a more specific entry wins the active mark; "/docs" itself opens the introduction.
      { label: "Docs", href: "/docs" },
    ];
  }, [templates, counts]);
  // The Templates menu holds the kinds, so /templates itself, or a template's page, counts as one under the first of
  // them: the bar marks Templates, and no single kind is marked. The pages of the kits count as /start.
  const under = currentHref === ALL_TEMPLATES_HREF || currentHref.startsWith(`${ALL_TEMPLATES_HREF}/`);
  const here = under && templates?.length && !templates.some((t) => t.href === currentHref) ? `${templates[0].href}/other` : currentHref === "/kits" || currentHref.startsWith("/kits/") ? START_HREF : currentHref;
  return (
    // A pointer or focus anywhere in the header fetches the search, so it opens at once.
    <div className="contents" onPointerOver={preloadSearch} onFocus={preloadSearch}>
    <SiteHeader
      leading={leading}
      // Under 340px the docs' Pages button leaves no room for the name beside the logo (the link is still named).
      brand={<Mark wordClassName={leading ? "max-[340px]:sr-only" : undefined} />}
      brandHref="/"
      brandLabel="some-uiux"
      nav={nav}
      currentHref={here}
      onNavigate={(href, e) => {
        if (!href.startsWith("/") || href.startsWith("/#")) return;
        e.preventDefault();
        router.push(href === "/docs" ? "/docs/introduction" : href);
      }}
      search={{ onOpen: onSearch, label: "Search docs", shortcut: mac ? ["⌘", "K"] : ["Ctrl", "K"] }}
      drawerExtra={<DrawerExtra repoUrl={repoUrl} />}
      actions={
        <>
          {/* Theme and GitHub leave the bar below 640px, as the header's Sign in and call to action do: the drawer has
              both, and with 44px touch targets the docs' Pages button, the logo, search, the account and the menu
              button already fill a phone's width. */}
          <span className="hidden sm:inline-flex">
            <ThemeToggle theme={theme} onThemeChange={(t) => setSiteTheme(t === "dark" ? "dark" : "light")} size="md" className="pointer-coarse:min-h-11 pointer-coarse:min-w-11" />
          </span>
          {repoUrl && (
            <Tooltip content="GitHub" className="hidden sm:inline-flex">
              <a
                href={repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="some-uiux on GitHub"
                className="grid size-8 place-items-center rounded-[9px] text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:size-11"
              >
                <GithubIcon />
              </a>
            </Tooltip>
          )}
          {/* Account: avatar menu, or Sign in once the copy gate is on; nothing when auth is off. */}
          <AuthUserMenu />
        </>
      }
      cta={cta}
      variant="marketing"
      breakpoint="lg"
      solid={solid}
      containerClassName="max-w-none"
    />
    </div>
  );
}
