"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { rankItems } from "@/components/ui/some-uiux/command-menu/command-utils";
import { useCodeGate, useCommandFirst } from "@/components/auth/code-gate";
import { KITS_LIVE } from "@/content/kits.generated";
import { copyPending, installCommand, promptPath } from "@/lib/handoff";
import { hit } from "@/lib/hits";
import { START_HREF } from "@/lib/kit-paths";
import { writeClipboard } from "@/lib/some-uiux/utils";
import { useIsMac } from "./client-hooks";
import { SaveIcon } from "./icons";
import { togglePick, usePicks } from "./picks";
import { useRecentPages } from "./recent-pages";
import { matchReason, rankEntries, type SearchEntry } from "./search-index";
import { useSearchIndex } from "./search-state";
import { Sheet } from "./sheet";
import { SearchField, type SiteSearchProps } from "./site-search";
import { groundVars } from "./thing";
import { ThingPic } from "./thing-pic";
import { toast } from "./toast";

/**
 * Pages that are not in the index (the whole library, the release notes, every template at once, and the pages outside
 * /docs/), searched and ranked with it and listed first under "Go to" before anything is typed.
 */
const QUICK: SearchEntry[] = [
  {
    slug: "gallery",
    title: "Everything in the library",
    section: "Go to",
    category: "",
    description: "Every component, block and template with a picture, filtered by section and category.",
    keywords: ["Gallery", "Browse every item", "Pictures of every page"],
    uses: 3,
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
          keywords: ["Themes", "Choose a look", "Verified designs"],
          uses: 3,
        },
      ]
    : []),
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
/** What most people come for, by page: the first things to see before anything is typed. */
const BASICS = ["button", "input", "dialog", "data-table", "date-picker", "chart"];
const POPULAR = ["chat composer", "pricing", "sign in"];
/** How many results are drawn at first; the rest follow as the highlight or the scroll nears the end. */
const SHOWN = 40;

/** A line of text with the matched words marked. */
function Marked({ text, ranges }: { text: string; ranges: [number, number][] }) {
  const out: ReactNode[] = [];
  let at = 0;
  for (const [a, b] of ranges) {
    if (a > at) out.push(text.slice(at, a));
    out.push(
      <mark key={a}>{text.slice(a, b)}</mark>,
    );
    at = b;
  }
  out.push(text.slice(at));
  return <>{out}</>;
}

const Picture = ({ entry, sizes }: { entry: SearchEntry; sizes: string }) => (
  <span className="site-pic site-g" aria-hidden="true" style={groundVars(entry.ground)}>
    {entry.picture && entry.ground && <ThingPic thing={{ slug: entry.picture, n: 0, ground: entry.ground }} sizes={sizes} />}
  </span>
);

interface Row {
  entry: SearchEntry;
  /** The heading it starts. */
  head?: string;
  /** Nothing matched by word: its letters did, so it says no reason. */
  loose?: boolean;
}

/**
 * The search over every listed page and category, the whole library and the release notes: matched on the name, what the
 * page is used for, its variants and examples and its description, the name first (see rankEntries), each result with why
 * it matched when its name does not say. Names on the left; from 1020px the highlighted thing itself on the right.
 * Before anything is typed: the pages opened last, six components to start with, then "Go to" and every page by part. The index loads the first time the
 * search opens. Keys: ↑ ↓ Home End, Enter opens, ⌘Enter in a new tab, ⌘C copies the command, ⌘⇧C the prompt, ⌘S saves it.
 */
export function SearchDialog({ open, onOpenChange, initialQuery = "" }: SiteSearchProps) {
  const mac = useIsMac();
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.defaultPrevented) return;
    e.preventDefault();
    onOpenChange(!open);
  });
  useEffect(() => {
    const on = (e: KeyboardEvent) => onKey(e);
    document.addEventListener("keydown", on);
    return () => document.removeEventListener("keydown", on);
  }, []);
  return open ? <SearchSheet initialQuery={initialQuery} mac={mac} onClose={() => onOpenChange(false)} /> : null;
}

function SearchSheet({ initialQuery, mac, onClose }: { initialQuery: string; mac: boolean; onClose: () => void }) {
  const router = useRouter();
  const id = useId();
  const { index, failed } = useSearchIndex(true);
  const [query, setQuery] = useState(initialQuery);
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(SHOWN);
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const saved = usePicks();
  const { allow } = useCodeGate();
  const commandFirst = useCommandFirst();
  // The pages opened last lead the list, the one on screen left out: nobody searches for where they are.
  const here = usePathname().replace(/\/+$/, "").split("/").pop();
  const recent = useRecentPages();

  // One array for ranking (its prepared words are cached per array), the quick pages first.
  const all = useMemo(() => (index ? [...QUICK, ...index.entries] : QUICK), [index]);
  const rows = useMemo<Row[]>(() => {
    const q = query.trim();
    if (q) {
      const ranked = rankEntries(all, q);
      if (ranked.length) return ranked.map((entry) => ({ entry }));
      // Nothing by word: a fuzzy match on the names still finds a typo ("pricng").
      return rankItems(all.filter((e) => !e.group).map((entry) => ({ id: entry.slug, label: entry.title, entry })), q).map(({ item }) => ({ entry: item.entry, loose: true }));
    }
    // They come with the index: until then nothing stands where they will, so nothing jumps.
    if (!index && !failed) return [];
    const by = new Map(all.map((e) => [e.slug, e]));
    const last = recent.filter((s) => s !== here).flatMap((s) => by.get(s) ?? []);
    const pages = all.filter((e) => !e.group);
    const groups: [string, SearchEntry[]][] = [["Opened last", last], ["Start with", BASICS.filter((s) => s !== here && !last.some((e) => e.slug === s)).flatMap((s) => by.get(s) ?? [])], ...["Go to", ...(index?.groups ?? [])].map((g): [string, SearchEntry[]] => [g, pages.filter((e) => e.section === g)])];
    return groups.flatMap(([head, entries]) => entries.map((entry, i) => ({ entry, ...(i === 0 ? { head } : {}) })));
  }, [all, index, failed, query, recent, here]);

  const now = rows[Math.min(at, rows.length - 1)]?.entry;
  const change = (q: string) => {
    setQuery(q);
    setAt(0);
    setShown(SHOWN);
    list.current?.scrollTo(0, 0);
  };
  const move = (to: number) => {
    const next = Math.max(0, Math.min(rows.length - 1, to));
    setAt(next);
    if (next > shown - 8) setShown(Math.min(rows.length, next + SHOWN));
    requestAnimationFrame(() => list.current?.querySelector(`[data-i="${next}"]`)?.scrollIntoView({ block: "nearest" }));
  };
  const go = (e: SearchEntry, tab = false) => {
    if (tab) return void window.open(pathOf(e), "_blank", "noopener");
    onClose();
    router.push(pathOf(e));
  };
  const copyCommand = async (e: SearchEntry) => {
    try {
      await writeClipboard(installCommand(e.install!));
      hit({ type: "item_command", key: e.install! });
      toast(`Command for ${e.title} copied`);
    } catch {
      toast("Could not copy: the browser blocked the clipboard");
    }
  };
  const copyPrompt = async (e: SearchEntry) => {
    // Copying a prompt needs an account once the gate is on (the sign-in dialog opens over the search).
    if (!allow({ item: e.slug, kind: "prompt" })) return;
    const text = fetch(promptPath(e.slug)).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))));
    try {
      await copyPending(text, writeClipboard);
      toast(`Prompt for ${e.title} copied. Paste it to your agent.`);
    } catch {
      toast("Could not copy the prompt");
    }
  };
  const save = (e: SearchEntry) => toast(togglePick(e.slug) ? `${e.title} is saved` : `${e.title} is no longer saved`);
  const takeable = now && now.install !== undefined;

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const mod = mac ? e.metaKey : e.ctrlKey;
    const key = e.key.toLowerCase();
    const step = { ArrowDown: at + 1, ArrowUp: at - 1, PageDown: at + 8, PageUp: at - 8 }[e.key];
    if (step !== undefined) {
      e.preventDefault();
      // Past either end the highlight comes round.
      move(e.key === "ArrowDown" && at === rows.length - 1 ? 0 : e.key === "ArrowUp" && at === 0 ? rows.length - 1 : step);
    } else if (e.key === "Enter" && now && !e.nativeEvent.isComposing) {
      e.preventDefault();
      go(now, mod);
    } else if (mod && key === "c" && takeable) {
      // With text selected in the field, ⌘C copies that text as usual.
      if (!e.shiftKey && field.current && field.current.selectionStart !== field.current.selectionEnd) return;
      e.preventDefault();
      void (e.shiftKey ? copyPrompt(now) : copyCommand(now));
    } else if (mod && key === "s" && takeable) {
      e.preventDefault();
      save(now);
    }
  };

  const why = (r: Row): ReactNode => {
    const e = r.entry;
    const reason = query.trim() && !r.loose ? matchReason(e, query) : undefined;
    if (!reason) return e.group ? `${e.count} in ${e.section}` : e.section === "Go to" ? e.description : [e.section, e.category].filter(Boolean).join(" / ");
    return (
      <>
        {reason.label}: <Marked text={reason.text} ranges={reason.ranges} />
      </>
    );
  };

  const key = (k: string) => (
    <kbd aria-hidden="true" className="site-kbd">
      {mac ? "⌘" : "Ctrl "}
      {k}
    </kbd>
  );

  return (
    <Sheet label="Search" className="site-seek" onClose={onClose}>
      <SearchField
        ref={field}
        value={query}
        onChange={change}
        onClose={onClose}
        onKeyDown={onKeyDown}
        role="combobox"
        aria-expanded="true"
        aria-autocomplete="list"
        aria-controls={`${id}-list`}
        aria-activedescendant={now ? `${id}-${at}` : undefined}
      />
      <div className="site-hits">
        {index && !query.trim() && (
          <p className="site-tries">
            Try
            {POPULAR.map((p) => (
              <button
                key={p}
                type="button"
                className="site-btn"
                data-small=""
                onClick={() => {
                  change(p);
                  field.current?.focus();
                }}
              >
                {p}
              </button>
            ))}
          </p>
        )}
        {/* The list itself scrolls: it belongs to the field (aria-controls), whose keys move in it. */}
        <div
          ref={list}
          role="listbox"
          id={`${id}-list`}
          aria-label="Results"
          onScroll={(e) => e.currentTarget.scrollTop + e.currentTarget.clientHeight > e.currentTarget.scrollHeight - 800 && shown < rows.length && setShown((n) => Math.min(rows.length, n + SHOWN))}
        >
          {rows.slice(0, shown).map((r, i) => (
            <div key={`${r.head ?? ""}${r.entry.slug}${i}`} role="presentation" className="relative">
              {r.head && <h3 aria-hidden="true">{r.head}</h3>}
              <div role="option" id={`${id}-${i}`} data-i={i} aria-selected={i === at} className="site-hit" onPointerMove={() => i !== at && setAt(i)} onClick={(e) => go(r.entry, e.metaKey || e.ctrlKey)}>
                <Picture entry={r.entry} sizes="76px" />
                <div>
                  <b className={r.entry.isNew ? "site-new" : undefined}>
                    {r.entry.title}
                    {r.entry.isNew && <span className="sr-only"> (new)</span>}
                  </b>
                  <p>{why(r)}</p>
                </div>
              </div>
              {/* On a screen without the large picture beside the list. Out of the way of the list's own semantics: a result has one action there, and its page has the same button. */}
              {r.entry.install && (
                <button type="button" tabIndex={-1} aria-hidden="true" aria-pressed={saved.includes(r.entry.slug)} className="site-btn site-save" data-small="" onClick={() => save(r.entry)}>
                  <SaveIcon />
                  {saved.includes(r.entry.slug) ? "Saved" : "Save"}
                </button>
              )}
            </div>
          ))}
        </div>
        {index && !rows.length && (
          <div className="flex flex-col items-start gap-3 px-4 py-6">
            <p className="text-[17px]">Nothing matches “{query.trim()}”. Say what it does, or look through everything.</p>
            <p className="flex flex-wrap gap-2">
              {POPULAR.map((p) => (
                <button
                  key={p}
                  type="button"
                  className="site-btn"
                  onClick={() => {
                    change(p);
                    field.current?.focus();
                  }}
                >
                  {p}
                </button>
              ))}
              <button type="button" className="site-btn" data-fill="" onClick={() => go(QUICK[0])}>
                Everything in the library
              </button>
            </p>
          </div>
        )}
        {!index && (
          <p role="status" className="px-4 py-3 text-(--site-soft)">
            {failed ? "The list of things could not load. Close the search and open it to try again." : "Loading everything…"}
          </p>
        )}
        <p role="status" className="sr-only">
          {index && query.trim() ? `${rows.length} ${rows.length === 1 ? "result" : "results"}` : ""}
        </p>
      </div>
      {/* A picture of what is highlighted; its actions have keys in the field, so nothing here is in the tab order. */}
      <aside className="site-peek site-g" style={groundVars(now?.ground)}>
        {now && (
          <>
            <Picture entry={now} sizes="420px" />
            <h3 aria-hidden="true">{now.title}</h3>
            <p aria-hidden="true" className="line-clamp-4">
              {now.description}
            </p>
            {takeable && (
              <div aria-hidden="true" className="flex flex-wrap gap-2 pt-2">
                {/* What needs no account comes first when signed out, and the prompt says that it needs one. */}
                {(commandFirst ? (["command", "prompt"] as const) : (["prompt", "command"] as const)).map((t, i) => (
                  <button key={t} type="button" tabIndex={-1} className={i ? "site-btn order-1" : "site-btn"} data-fill={i ? undefined : ""} onClick={() => void (t === "prompt" ? copyPrompt(now) : copyCommand(now))}>
                    {t === "command" ? (i ? "Command" : "Copy command") : i ? "Prompt, with a free account" : "Copy prompt"} {key(t === "prompt" ? "⇧C" : "C")}
                  </button>
                ))}
                <button type="button" tabIndex={-1} className="site-btn" onClick={() => save(now)}>
                  {saved.includes(now.slug) ? "Saved" : "Save"} {key("S")}
                </button>
              </div>
            )}
          </>
        )}
      </aside>
    </Sheet>
  );
}
