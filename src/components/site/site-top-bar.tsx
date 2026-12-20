"use client";

import { useRouter } from "next/navigation";
import { createContext, useId, useEffect, useMemo, useState, type ReactNode } from "react";
import { SiteHeader, type NavEntry, type NavMegaItem } from "@/components/ui/some-uiux/blocks/site/site-header";
import { CommandMenu, type CommandAction, type CommandItem } from "@/components/ui/some-uiux/command-menu/command-menu";
import { rankItems } from "@/components/ui/some-uiux/command-menu/command-utils";
import { ThemeToggle } from "@/components/ui/some-uiux/theme-toggle";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { PicFallback, Thumb } from "@/components/landing/wall/thumb";
import { NextLink } from "@/components/docs/next-link";
import { AuthUserMenu } from "@/components/auth/auth-user-menu";
import { useCodeGate } from "@/components/auth/code-gate";
import { cn } from "@/lib/utils";
import { writeClipboard } from "@/lib/some-uiux/utils";
import { copyPending, installCommand, promptPath } from "@/lib/handoff";
import { GithubIcon, Mark } from "./brand";
import { setSiteTheme, useIsMac, useSiteTheme } from "./client-hooks";
import { loadSearchIndex, matchReason, rankEntries, type MatchReason, type SearchEntry, type SearchIndex } from "./search-index";
import type { NavCount, SiteCounts } from "./site-data";
import { ALL_TEMPLATES_HREF } from "./site-links";

export interface SiteTopBarProps {
  /** Before the logo, e.g. the docs' sidebar trigger on small screens. */
  leading?: ReactNode;
  /** The current path, for the active link. */
  currentHref: string;
  /** The template categories; null while they load (the Templates menu then shows its "All templates" row only). */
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

/**
 * The Templates menu's preview pane: the hovered (or focused) category's first templates as pictures with their names,
 * each a link. One template fills the pane, two share it in rows, three put the first beside the other two, four make a
 * 2 by 2 grid, so the pane is never half empty.
 */
function TemplatePreview({ item, templates }: { item: NavMegaItem | undefined; templates: NavCount[] }) {
  const t = templates.find((x) => x.href === item?.href) ?? templates[0];
  const pages = t?.pages ?? [];
  if (!t || !pages.length) return null;
  const n = pages.length;
  return (
    <div className="flex h-full min-h-[320px] flex-col gap-2 p-1.5">
      <p className="flex items-baseline justify-between gap-2 px-1 text-[13px] font-medium text-foreground">
        {t.label}
        <span className="text-[12px] font-normal text-muted-foreground tabular-nums">
          {n < t.count ? `${n} of ${t.count}` : t.count} {t.count === 1 ? "template" : "templates"}
        </span>
      </p>
      <ul className={cn("grid min-h-0 flex-1 gap-2", n === 1 ? "grid-cols-1 grid-rows-1" : n === 2 ? "grid-cols-1 grid-rows-2" : "grid-cols-2 grid-rows-2")}>
        {pages.map((p, i) => (
          <li key={p.slug} className={cn("min-h-0 min-w-0", n === 3 && i === 0 && "row-span-2")}>
            <NextLink
              href={`/docs/${p.slug}`}
              data-panel-link=""
              className="group/tile flex h-full flex-col overflow-hidden rounded-[10px] border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-[box-shadow,border-color] duration-(--su-dur-fast) ease-(--su-ease-out) outline-none hover:border-[color-mix(in_srgb,var(--foreground)_22%,var(--border))] hover:shadow-[0_8px_24px_-12px_rgb(0_0_0/0.3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
            >
              <span className="relative block min-h-0 flex-1 overflow-hidden bg-background">
                {p.picture ? (
                  <Thumb slug={p.slug} n={0} small fallback={<PicFallback category={t.label} shape="page" />} className="absolute inset-0 size-full" />
                ) : (
                  <span aria-hidden="true" className="absolute inset-0">
                    <PicFallback category={t.label} shape="page" />
                  </span>
                )}
              </span>
              <span className="truncate border-t px-2 py-1.5 text-[12px] font-medium text-foreground/90 group-hover/tile:text-foreground">{p.title}</span>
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
              kind: "dropdown" as const,
              label: "Templates",
              count: total,
              items: (templates ?? []).map((t) => ({ label: t.label, href: t.href, count: t.count })),
              featured: templates?.some((t) => t.pages?.length) ? (hot: NavMegaItem | undefined) => <TemplatePreview item={hot} templates={templates} /> : undefined,
              featuredWidth: 380,
              footer: { text: "Full pages you copy and adapt.", link: { label: total ? `All templates (${total})` : "All templates", href: ALL_TEMPLATES_HREF } },
            },
          ]
        : []),
      { label: "Flows", href: "/flows" },
      { label: "Gallery", href: "/docs/gallery" },
      { label: "What’s new", href: "/docs/whats-new", badge: counts?.new ? `${counts.new} new` : undefined },
      // Last, so a more specific entry wins the active mark; "/docs" itself opens the introduction.
      { label: "Docs", href: "/docs" },
    ];
  }, [templates, counts]);
  return (
    <SiteHeader
      leading={leading}
      // Under 340px the docs' Pages button leaves no room for the name beside the logo (the link is still named).
      brand={<Mark wordClassName={leading ? "max-[340px]:sr-only" : undefined} />}
      brandHref="/"
      brandLabel="some-uiux"
      nav={nav}
      currentHref={currentHref}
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
  );
}

/* ── Search ── */

/**
 * Opens the page's search (the docs shell and the 404 page provide it), for a "Search the docs" button in a page; a
 * query opens it with that search typed in.
 */
export const SearchOpener = createContext<((query?: string) => void) | null>(null);

/**
 * The search index once `enabled` (fetched on first use, then shared): null while it loads, and `failed` when it could
 * not; turning `enabled` on again after a failure tries again, showing it as loading meanwhile.
 */
export function useSearchIndex(enabled: boolean): { index: SearchIndex | null; failed: boolean } {
  const [state, setState] = useState<{ index: SearchIndex | null; failed: boolean }>({ index: null, failed: false });
  const [wasEnabled, setWasEnabled] = useState(enabled);
  if (enabled !== wasEnabled) {
    setWasEnabled(enabled);
    if (enabled && state.failed) setState({ index: null, failed: false });
  }
  useEffect(() => {
    if (!enabled || state.index || state.failed) return;
    let live = true;
    loadSearchIndex().then(
      (index) => live && setState({ index, failed: false }),
      () => live && setState({ index: null, failed: true }),
    );
    return () => {
      live = false;
    };
  }, [enabled, state.index, state.failed]);
  return state;
}

/**
 * Pages that are not in the index (the gallery, the release notes, every template at once, and the pages outside
 * /docs/), searched and ranked with it and listed first under "Go to" before anything is typed.
 */
const QUICK: SearchEntry[] = [
  {
    slug: "gallery",
    title: "Gallery",
    section: "Go to",
    category: "",
    description: "Every component, block and template with a picture, filtered by section and category.",
    keywords: ["Browse every item", "Pictures of every page"],
    uses: 2,
  },
  {
    slug: "whats-new",
    title: "What’s new",
    section: "Go to",
    category: "",
    description: "The newest release: the pages it added and what changed.",
    keywords: ["Changelog", "Release notes", "Latest release"],
    uses: 3,
  },
  {
    slug: "gallery?section=templates",
    title: "All templates",
    section: "Go to",
    category: "",
    description: "Every template in the gallery: full pages you copy and adapt.",
    keywords: ["Full pages", "Starter apps"],
    uses: 2,
  },
  {
    slug: "go-flows",
    href: "/flows",
    title: "Flows",
    section: "Go to",
    category: "",
    description: "Whole user journeys built from the kit's blocks: every screen, every state and a phone layout.",
    keywords: ["User journeys", "Screens", "Onboarding", "Checkout"],
    uses: 4,
  },
  {
    slug: "go-wallpapers",
    href: "/wallpapers",
    title: "Wallpapers",
    section: "Go to",
    category: "",
    description: "Dithered wallpapers for desktop and phone, and a maker for your own. Free to download.",
    keywords: ["Wallpaper", "Background", "Download", "Desktop", "Phone"],
    uses: 5,
  },
  {
    slug: "go-sponsor",
    href: "/sponsor",
    title: "Sponsor",
    section: "Go to",
    category: "",
    description: "Support the kit: GitHub Sponsors, MoMo / VietQR, or a star on GitHub.",
    keywords: ["Sponsor", "Donate", "Coffee", "Support"],
    uses: 4,
  },
];
/** Where a result leads: its own address, else its docs page. */
const pathOf = (e: SearchEntry) => e.href ?? `/docs/${e.slug}`;
const POPULAR = ["chat composer", "pricing", "data table"];

/** A line of text with the matched words marked. */
function Marked({ text, ranges }: { text: string; ranges: [number, number][] }) {
  const out: ReactNode[] = [];
  let at = 0;
  for (const [a, b] of ranges) {
    if (a > at) out.push(text.slice(at, a));
    out.push(
      <mark key={a} className="bg-transparent font-medium text-foreground underline decoration-[color-mix(in_srgb,var(--foreground)_35%,transparent)] underline-offset-[3px]">
        {text.slice(a, b)}
      </mark>,
    );
    at = b;
  }
  out.push(text.slice(at));
  return <>{out}</>;
}

/** Under a result: why it matched ("Used for: Set an approval policy"), when its name alone does not say. */
function Why({ reason }: { reason: MatchReason }) {
  return (
    <>
      <span>{reason.label}: </span>
      <Marked text={reason.text} ranges={reason.ranges} />
    </>
  );
}

/** A result's mark: a New dot (its name read as text). */
function Marks({ entry }: { entry: SearchEntry }) {
  if (!entry.isNew) return null;
  return (
    <span className="inline-flex items-center gap-1.5">
      {entry.isNew && (
        <span className="inline-flex items-center">
          <span aria-hidden="true" className="inline-block size-1.5 rounded-full bg-emerald-500" />
          <span className="sr-only">New</span>
        </span>
      )}
    </span>
  );
}

/** The search's preview pane: the highlighted page's picture, name and description. */
function SearchPreview({ entry, count }: { entry: SearchEntry | undefined; count: number }) {
  // The picture follows the highlight once it rests for a moment, so arrowing down the list loads only where it stops.
  const [shown, setShown] = useState(entry?.slug);
  useEffect(() => {
    const t = window.setTimeout(() => setShown(entry?.slug), 120);
    return () => window.clearTimeout(t);
  }, [entry?.slug]);
  if (!entry)
    return (
      <div className="flex h-full flex-col justify-center gap-2 px-2 text-[12.5px] leading-relaxed text-muted-foreground">
        <p className="text-[13px] font-medium text-foreground">Search {count ? `${count} pages` : "the docs"}</p>
        <p>By name, or by what you need: “sign in”, “pricing table”, “dark mode”. ↑ ↓ to preview, ↵ to open.</p>
      </div>
    );
  const page = entry.section !== "Docs" && entry.section !== "Go to" && !entry.group;
  const where = entry.group ? `${entry.section} category` : [entry.section, entry.category].filter(Boolean).join(" / ");
  const mosaic = entry.group && entry.pictures && entry.pictures.length > 1 ? entry.pictures : undefined;
  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[16/10] overflow-hidden rounded-[10px] border bg-background">
        {mosaic ? (
          // A category: its first pages' pictures, two by two, each in its own cell (a hairline apart).
          <ul aria-hidden="true" className={cn("grid size-full grid-cols-2 gap-px bg-border", mosaic.length === 2 ? "grid-rows-1" : "grid-rows-2")}>
            {mosaic.map((slug, i) => (
              <li key={slug} className={cn("relative min-h-0 overflow-hidden bg-background", mosaic.length === 3 && i === 0 && "row-span-2")}>
                {shown === entry.slug ? (
                  <Thumb slug={slug} n={0} small fallback={<PicFallback category={entry.title} />} className="absolute inset-0 size-full" />
                ) : (
                  <PicFallback category={entry.title} />
                )}
              </li>
            ))}
          </ul>
        ) : entry.picture && shown === entry.slug ? (
          <Thumb key={entry.picture} slug={entry.picture} n={0} small fallback={<PicFallback category={entry.category || entry.title} />} className="size-full" />
        ) : (
          <div aria-hidden="true" className="size-full">
            <PicFallback category={entry.category || entry.title} shape={page && entry.section !== "Templates" ? "block" : "page"} />
          </div>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] font-semibold text-foreground">
          {entry.title}
          {entry.isNew && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-500" />
              New
            </span>
          )}
        </p>
        <p className="text-[12px] text-muted-foreground">{where}</p>
      </div>
      <p className="line-clamp-5 text-[12.5px] leading-relaxed text-muted-foreground">{entry.description}</p>
    </div>
  );
}

/**
 * The ⌘K / Ctrl+K search over every listed page and category, plus the gallery and the release notes: matched on the
 * name, what the page is used for, its variants and examples and its description, the name first (see rankEntries).
 * Each result says why it matched when its name does not. The index loads the first time the search opens. From
 * 768px a pane previews the highlighted result. `initialQuery`: the search it opens with.
 */
export function SiteSearch({ open, onOpenChange, initialQuery }: { open: boolean; onOpenChange: (open: boolean) => void; initialQuery?: string }) {
  const router = useRouter();
  const { index, failed } = useSearchIndex(open);
  const { allow: allowCopy } = useCodeGate();

  const { all, pageItems, entries } = useMemo(() => {
    // One array for ranking (its prepared words are cached per array), the quick pages first.
    const all = index ? [...QUICK, ...index.entries] : QUICK;
    const entries = new Map(all.map((e) => [e.slug, e]));
    // Before anything is typed: the quick pages under "Go to", then every page by its section, in sidebar order.
    const pageItems: CommandItem[] = all
      .filter((p) => !p.group)
      .map((p) => ({
        id: p.slug,
        label: p.title,
        group: p.section,
        meta: p.category || undefined,
        badge: <Marks entry={p} />,
        onSelect: () => router.push(pathOf(p)),
      }));
    return { all, pageItems, entries };
  }, [index, router]);

  // A ranked result: one flat list, best first; each row says where it lives (so no group headers) and, matched by
  // word, why it matched.
  const result = (p: SearchEntry, query: string | null): CommandItem => {
    const why = query === null ? undefined : matchReason(p, query);
    return {
      id: p.slug,
      label: p.title,
      meta: p.group ? `${p.section} category` : [p.section, p.category].filter(Boolean).join(" / "),
      badge: <Marks entry={p} />,
      description: why ? <Why reason={why} /> : undefined,
      onSelect: () => router.push(pathOf(p)),
    };
  };

  // ⌘C, ⌘⇧C and ⌘↵ on the highlighted result. The copies start inside the key press, which the clipboard requires.
  const actions = useMemo<CommandAction[]>(() => {
    const installable = (item: CommandItem) => Boolean(entries.get(item.id)?.install);
    return [
      {
        id: "install",
        hotkey: "mod+c",
        label: "install",
        when: installable,
        // With text selected in the field, ⌘C copies that text as usual.
        yieldToSelection: true,
        run: async (item) => {
          const e = entries.get(item.id)!;
          try {
            await writeClipboard(installCommand(e.install!));
            return "Install command copied";
          } catch {
            return "Could not copy: the browser blocked the clipboard";
          }
        },
      },
      {
        id: "prompt",
        hotkey: "mod+shift+c",
        label: "prompt",
        when: installable,
        run: async (item) => {
          const e = entries.get(item.id)!;
          // Copying the agent prompt needs an account once the gate is on (the sign-in dialog opens over the palette).
          if (!allowCopy({ item: e.slug, kind: "prompt" })) return "Sign in to copy the prompt";
          const text = fetch(promptPath(e.slug)).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))));
          try {
            await copyPending(text, writeClipboard);
            return "Agent prompt copied";
          } catch {
            return "Could not copy the prompt";
          }
        },
      },
      {
        id: "new-tab",
        hotkey: "mod+enter",
        label: "new tab",
        run: (item) => {
          const e = entries.get(item.id);
          window.open(e ? pathOf(e) : `/docs/${item.id}`, "_blank", "noopener");
          return "Opened in a new tab";
        },
      },
    ];
  }, [entries, allowCopy]);

  const items = useMemo<CommandItem[]>(
    () =>
      index
        ? pageItems
        : [
            ...pageItems,
            { id: "loading", label: failed ? "Search could not load. Close and open it to try again." : "Loading pages…", group: "Pages", disabled: true },
          ],
    [index, pageItems, failed],
  );

  return (
    <CommandMenu
      items={items}
      groups={["Go to", ...(index?.groups ?? [])]}
      open={open}
      onOpenChange={onOpenChange}
      initialQuery={initialQuery}
      actions={index ? actions : undefined}
      placeholder="Search by name or by what you need…"
      aria-label="Search the docs"
      maxRecents={0}
      search={(_, query) => {
        const ranked = rankEntries(all, query);
        if (ranked.length) return ranked.map((e) => result(e, query));
        // Nothing by word: a fuzzy match on the names still finds a typo ("pricng"); its letters, not a word, matched.
        return rankItems(pageItems, query).map((r) => result(entries.get(r.item.id)!, null));
      }}
      empty={(query, { setQuery }) =>
        !index ? (
          <span role="status">{failed ? "Search could not load. Close and open it to try again." : "Loading pages…"}</span>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <p>No results for “{query}”.</p>
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                router.push("/docs/gallery");
              }}
              className="inline-flex h-8 items-center rounded-[9px] bg-card px-3 text-[13px] font-medium text-foreground shadow-[0_0_0_1px_var(--border)] hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:h-10"
            >
              Browse the Gallery <span aria-hidden="true">&nbsp;→</span>
            </button>
            <p className="flex flex-wrap items-center justify-center gap-1.5 text-[12.5px]">
              Try
              {POPULAR.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setQuery(p)}
                  className="rounded-full bg-muted px-2 py-0.5 text-foreground/85 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:min-h-10"
                >
                  {p}
                </button>
              ))}
            </p>
          </div>
        )
      }
      footer={
        <>
          <span aria-hidden="true" className="inline-block size-1.5 rounded-full bg-emerald-500" />
          <span>{index?.release ? `New in ${index.release}` : "New"}</span>
        </>
      }
      aside={(item) => <SearchPreview entry={item ? entries.get(item.id) : undefined} count={pageItems.length - QUICK.length} />}
    />
  );
}
