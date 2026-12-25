"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CommandMenu, type CommandAction, type CommandItem } from "@/components/ui/some-uiux/command-menu/command-menu";
import { rankItems } from "@/components/ui/some-uiux/command-menu/command-utils";
import { PicFallback, Thumb } from "@/components/landing/wall/thumb";
import { useCodeGate } from "@/components/auth/code-gate";
import { KITS_LIVE } from "@/content/kits.generated";
import { START_HREF } from "@/lib/kit-paths";
import { cn } from "@/lib/utils";
import { writeClipboard } from "@/lib/some-uiux/utils";
import { copyPending, installCommand, promptPath } from "@/lib/handoff";
import { useRecentPages } from "./recent-pages";
import { matchReason, rankEntries, type MatchReason, type SearchEntry } from "./search-index";
import type { SiteSearchProps } from "./site-search";
import { useSearchIndex } from "./search-state";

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
    description: "Every release, newest first, with what each one added.",
    keywords: ["Changelog", "Release notes", "Latest release"],
    uses: 3,
  },
  {
    slug: "go-templates",
    href: "/templates",
    title: "All templates",
    section: "Go to",
    category: "",
    description: "Whole sites and apps by what you are building, each with a large picture and a live preview.",
    keywords: ["Whole sites", "Starter apps"],
    uses: 2,
  },
  ...(KITS_LIVE
    ? [
        {
          slug: "go-kits",
          href: START_HREF,
          title: "Style kits",
          section: "Go to",
          category: "",
          description: "Finished pages for one kind of site each, with items, colours and fonts chosen together and checked by eye.",
          keywords: ["Themes", "Pick a look", "Verified designs"],
          uses: 3,
        },
      ]
    : []),
  {
    slug: "go-saved",
    href: "/docs/gallery?saved=1",
    title: "Saved items",
    section: "Go to",
    category: "",
    description: "The items you marked with the heart, kept in this browser.",
    keywords: ["Favourites", "Bookmarks"],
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
export function SearchDialog({ open, onOpenChange, initialQuery }: SiteSearchProps) {
  const router = useRouter();
  const { index, failed } = useSearchIndex(open);
  // The pages opened last lead the list, the one on screen left out: nobody searches for where they are.
  const here = usePathname().replace(/\/+$/, "").split("/").pop();
  const recents = useRecentPages().filter((s) => s !== here);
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
      recents={recents}
      onRecentsChange={() => {}}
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
