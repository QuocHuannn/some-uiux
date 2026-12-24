"use client";
/** @registry name="template-help-articles" type="block" title="Help Articles" description="The back office of a help center on the App Shell: articles grouped by collection with status filters and search, reordered by dragging or Alt and the arrows; an editor that writes the title, summary and sections in place, with autosave, publish and review; an insights panel with 30 days of views, votes, the searches that land on the article, who can read it and when to check it again; searches that found nothing, each a click from a new draft; and reader comments to resolve, with Undo throughout." */

/**
 * HelpArticlesTemplate: where a support team writes and looks after its help center. Three pages share one shell:
 * Articles (list and editor), Missing answers (searches with no result) and Reader comments. The article list has one
 * tab stop; the arrow keys move the selection and open the article, Enter jumps to its title, Alt + Up / Down
 * reorders it inside its collection.
 *
 * Panes: from 1280px the insights panel opens beside the editor (it starts closed); below that it is a sheet. Below
 * 768px the list and the editor take turns, with Back.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { AppShell } from "../../app-shell/app-shell";
import type { SidebarNode } from "../../sidebar/sidebar-utils";
import { Button } from "../../../button";
import { SegmentedControl } from "../../../segmented-control";
import { Select } from "../../../select";
import { Sheet } from "../../../sheet";
import { ToastProvider, useToast } from "../../../toast";
import { RowShell, MotionStyle, useMotionList } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";
import {
  SAMPLE_ARTICLES,
  SAMPLE_COLLECTIONS,
  SAMPLE_MISSED,
  SAMPLE_NOTES,
  SAMPLE_PRODUCT,
  sum,
  type ArticleStatus,
  type HelpArticle,
  type HelpCollection,
  type MissedSearch,
  type ReaderNote,
} from "./help-articles-data";
import { ArticleEditor, GLYPH, InsightsPanel, StatusLabel, glyph } from "./help-articles-parts";

export * from "./help-articles-data";

export type HelpPage = "articles" | "missing" | "comments";

export interface HelpArticlesTemplateProps {
  articles?: HelpArticle[];
  collections?: HelpCollection[];
  missed?: MissedSearch[];
  notes?: ReaderNote[];
  product?: string;
  /** The person writing: new drafts are theirs. */
  author?: string;
  defaultPage?: HelpPage;
  defaultArticle?: string;
  /** Called with the article after each edit, publish or move. */
  onArticleChange?: (article: HelpArticle) => void;
  /** Called with a collection's article ids in their new order. */
  onReorder?: (collection: string, ids: string[]) => void;
  layout?: "page" | "fill";
  embedded?: boolean;
  labelPrefix?: string;
  className?: string;
}

type Mode = "wide" | "split" | "phone";
const WIDE = "(min-width: 1280px)";
const SPLIT = "(min-width: 768px)";
const subscribe = (cb: () => void) => {
  const a = matchMedia(WIDE);
  const b = matchMedia(SPLIT);
  a.addEventListener("change", cb);
  b.addEventListener("change", cb);
  return () => {
    a.removeEventListener("change", cb);
    b.removeEventListener("change", cb);
  };
};
const readMode = (): Mode => (matchMedia(WIDE).matches ? "wide" : matchMedia(SPLIT).matches ? "split" : "phone");

let made = 0;
const newId = (p: string) => `${p}-new-${++made}`;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function HelpArticlesTemplate(props: HelpArticlesTemplateProps) {
  return (
    <ToastProvider>
      <HelpArticles {...props} />
    </ToastProvider>
  );
}

function HelpArticles({
  articles: initial = SAMPLE_ARTICLES,
  collections = SAMPLE_COLLECTIONS,
  missed: initialMissed = SAMPLE_MISSED,
  notes: initialNotes = SAMPLE_NOTES,
  product = SAMPLE_PRODUCT,
  author = "Mira Lindqvist",
  defaultPage = "articles",
  defaultArticle,
  onArticleChange,
  onReorder,
  layout = "fill",
  embedded,
  labelPrefix,
  className,
}: HelpArticlesTemplateProps) {
  const toast = useToast();
  const uid = useId();
  const mode = useSyncExternalStore(subscribe, readMode, () => "wide" as Mode);
  const [articles, setArticles] = useState(initial);
  const artRef = useRef(articles);
  const [missed, setMissed] = useState(initialMissed);
  const [notes, setNotes] = useState(initialNotes);
  const [page, setPage] = useState<HelpPage>(defaultPage);
  const [scope, setScope] = useState<string | null>(null);
  const [status, setStatus] = useState<"all" | ArticleStatus>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(defaultArticle ?? initial[0]?.id ?? null);
  const [pane, setPane] = useState<"list" | "editor">(defaultArticle ? "editor" : "list");
  const [insights, setInsights] = useState(false);
  const [noteView, setNoteView] = useState<"open" | "resolved">("open");
  const [noteArticle, setNoteArticle] = useState<string | null>(null);
  const [saving, setSaving] = useState<Record<string, "saving" | "saved">>({});
  const [dragId, setDragId] = useState<string | null>(null);
  // Bumped when a focus request must land even though nothing else re-renders.
  const [, setFocusTick] = useState(0);
  const [announce, setAnnounce] = useState("");

  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const emptyRef = useRef<HTMLParagraphElement>(null);
  const focusAfter = useRef<{ row?: string; title?: boolean; section?: string; empty?: boolean; css?: string } | null>(null);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const dragEnd = useRef<(() => void) | null>(null);

  useEffect(() => {
    const t = timers.current;
    return () => {
      t.forEach(clearTimeout);
      dragEnd.current?.();
    };
  }, []);
  useEffect(() => {
    artRef.current = articles;
  }, [articles]);
  useEffect(() => {
    const f = focusAfter.current;
    if (!f) return;
    focusAfter.current = null;
    if (f.row) listRef.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(f.row)}"]`)?.focus();
    else if (f.title) titleRef.current?.focus();
    else if (f.empty) emptyRef.current?.focus();
    else if (f.css) pageRef.current?.querySelector<HTMLElement>(f.css)?.focus();
    else if (f.section) {
      const [sid, part] = f.section.split(":");
      const sec = editorRef.current?.querySelector<HTMLElement>(`[data-section="${CSS.escape(sid ?? "")}"]`);
      const move = part === "up" || part === "down" ? sec?.querySelector<HTMLButtonElement>(`[data-move="${part}"]`) : null;
      (move && !move.disabled ? move : sec?.querySelector<HTMLElement>("[data-field=heading]"))?.focus();
    }
  });

  const say = (t: string) => setAnnounce((a) => (a === t ? `${t}\u00a0` : t));
  const collName = useCallback((id: string) => collections.find((c) => c.id === id)?.name ?? "Collection", [collections]);

  /* ── Derived ── */
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return articles.filter((a) => (!scope || a.collection === scope) && (status === "all" || a.status === status) && q.every((w) => [a.title, a.summary, ...a.sections.map((x) => `${x.heading} ${x.body}`)].join(" ").toLowerCase().includes(w)));
  }, [articles, scope, status, query]);
  const groups = collections.map((c) => ({ ...c, items: visible.filter((a) => a.collection === c.id) })).filter((g) => g.items.length);
  const ordered = groups.flatMap((g) => g.items);
  const open = articles.find((a) => a.id === selected);
  const openNotes = notes.filter((n) => !n.resolved);
  const notesShown = notes.filter((n) => (noteView === "open" ? !n.resolved : n.resolved) && (!noteArticle || n.article === noteArticle));
  const noteRows = useMotionList(notesShown, (n) => n.id);
  const missedRows = useMotionList(missed, (m) => m.id);

  /* ── Article changes ── */
  const edit = (id: string, patch: Partial<HelpArticle>, text?: string) => {
    const next = artRef.current.map((a) => (a.id === id ? { ...a, ...patch, edited: "Just now" } : a));
    artRef.current = next;
    setArticles(next);
    const changed = next.find((a) => a.id === id);
    if (changed) onArticleChange?.(changed);
    if (text) say(text);
    const t = timers.current;
    clearTimeout(t.get(id));
    setSaving((s) => ({ ...s, [id]: "saving" }));
    t.set(
      id,
      setTimeout(() => {
        t.delete(id);
        setSaving((s) => ({ ...s, [id]: "saved" }));
      }, 600),
    );
  };
  const publish = () => {
    if (!open) return;
    const before = open.status;
    const to: ArticleStatus = open.status === "live" ? "draft" : "live";
    edit(open.id, { status: to });
    const title = to === "live" ? `“${open.title || "Untitled"}” is live` : `“${open.title || "Untitled"}” is back to draft`;
    say(title);
    toast({ title, action: { label: "Undo", onClick: () => (edit(open.id, { status: before }), say("Undone.")) } });
  };
  const sendForReview = () => {
    if (!open) return;
    const before = open.status;
    edit(open.id, { status: before === "review" ? "draft" : "review" }, before === "review" ? "Taken out of review." : "Sent for review.");
  };

  const select = (id: string, how: "pointer" | "key") => {
    setSelected(id);
    if (mode === "phone") {
      setPane("editor");
      focusAfter.current = { title: true };
    } else if (how === "key") focusAfter.current = { row: id };
  };
  const moveInCollection = (id: string, dir: -1 | 1 | number, absolute = false) => {
    const all = artRef.current;
    const a = all.find((x) => x.id === id);
    if (!a) return;
    const siblings = all.filter((x) => x.collection === a.collection);
    const from = siblings.findIndex((x) => x.id === id);
    const to = Math.max(0, Math.min(siblings.length - 1, absolute ? dir : from + dir));
    if (to === from) return;
    const reordered = siblings.filter((x) => x.id !== id);
    reordered.splice(to, 0, a);
    let k = 0;
    const next = all.map((x) => (x.collection === a.collection ? reordered[k++]! : x));
    artRef.current = next;
    setArticles(next);
    onReorder?.(a.collection, reordered.map((x) => x.id));
    say(`Moved to ${to + 1} of ${siblings.length} in ${collName(a.collection)}.`);
  };
  const startDrag = (e: ReactPointerEvent<HTMLElement>, id: string) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const coll = artRef.current.find((x) => x.id === id)?.collection;
    const onMove = (ev: PointerEvent) => {
      const rows = Array.from(listRef.current?.querySelectorAll<HTMLElement>(`[data-coll="${coll}"] [data-row]`) ?? []);
      const ids = rows.map((r) => r.dataset.row!);
      const from = ids.indexOf(id);
      let to = rows.findIndex((r) => {
        const b = r.getBoundingClientRect();
        return ev.clientY < b.top + b.height / 2;
      });
      if (to === -1) to = rows.length - 1;
      else if (to > from) to -= 1;
      if (to === from) return;
      // Rows on screen may be filtered: aim for the article that sits at `to` among all siblings.
      const sibs = artRef.current.filter((x) => x.collection === coll).map((x) => x.id);
      moveInCollection(id, sibs.indexOf(ids[to]!), true);
    };
    const end = () => {
      dragEnd.current = null;
      setDragId(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    dragEnd.current = end;
    setDragId(id);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const onRowKey = (e: ReactKeyboardEvent<HTMLButtonElement>, id: string) => {
    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      moveInCollection(id, e.key === "ArrowUp" ? -1 : 1);
      focusAfter.current = { row: id };
      return;
    }
    if (e.key === "ArrowRight" || e.key === "Enter") {
      e.preventDefault();
      setSelected(id);
      if (mode === "phone") setPane("editor");
      focusAfter.current = { title: true };
      setFocusTick((n) => n + 1);
      return;
    }
    const at = ordered.findIndex((a) => a.id === id);
    const to = e.key === "ArrowDown" ? at + 1 : e.key === "ArrowUp" ? at - 1 : e.key === "Home" ? 0 : e.key === "End" ? ordered.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const next = ordered[Math.max(0, Math.min(ordered.length - 1, to))];
    if (!next) return;
    if (mode === "phone") listRef.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(next.id)}"]`)?.focus();
    else select(next.id, "key");
  };
  const back = () => {
    setPane("list");
    focusAfter.current = selected && ordered.some((a) => a.id === selected) ? { row: selected } : ordered[0] ? { row: ordered[0].id } : { empty: true };
  };
  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    const t = e.target as HTMLElement;
    if (e.key === "Escape") {
      if (t === searchRef.current && query) {
        e.preventDefault();
        setQuery("");
      } else if (t.matches("input, textarea") && editorRef.current?.contains(t)) {
        e.preventDefault();
        if (mode === "phone" || !selected) back();
        else listRef.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(selected)}"]`)?.focus();
      } else if (mode === "phone" && pane === "editor" && !t.closest("dialog")) {
        e.preventDefault();
        back();
      }
      return;
    }
    if (t.closest("input, textarea, select, [role='menu'], dialog") || e.altKey) return;
    if (e.key === "/") {
      e.preventDefault();
      if (mode === "phone") setPane("list");
      searchRef.current?.focus();
    }
  };

  /* ── Missing answers and comments ── */
  const draftFrom = (m: MissedSearch) => {
    const before = { articles: artRef.current, missed };
    const a: HelpArticle = { id: newId("art"), title: capital(m.query), collection: m.collection, status: "draft", summary: "", sections: [{ id: newId("sec"), heading: "", body: "" }], author, edited: "Just now", audience: "everyone", reviewEvery: 180, views: Array(30).fill(0), helpful: 0, unhelpful: 0, searches: [{ query: m.query, count: m.count }] };
    const next = [...artRef.current, a];
    artRef.current = next;
    setArticles(next);
    setMissed((xs) => xs.filter((x) => x.id !== m.id));
    setPage("articles");
    setScope(null);
    setStatus("all");
    setQuery("");
    setSelected(a.id);
    if (mode === "phone") setPane("editor");
    focusAfter.current = { title: true };
    const title = `Draft started for “${m.query}”`;
    say(title);
    toast({
      title,
      action: {
        label: "Undo",
        onClick: () => {
          artRef.current = before.articles;
          setArticles(before.articles);
          setMissed(before.missed);
          setSelected((s) => (s === a.id ? (before.articles[0]?.id ?? null) : s));
          say("Undone.");
        },
      },
    });
  };
  const setCollectionFor = (m: MissedSearch, coll: string) => setMissed((xs) => xs.map((x) => (x.id === m.id ? { ...x, collection: coll } : x)));
  const resolve = (n: ReaderNote) => {
    const at = notesShown.findIndex((x) => x.id === n.id);
    const next = notesShown[at + 1] ?? notesShown[at - 1];
    setNotes((xs) => xs.map((x) => (x.id === n.id ? { ...x, resolved: !x.resolved } : x)));
    focusAfter.current = next ? { css: `[data-note="${CSS.escape(next.id)}"] [data-resolve]` } : { empty: true };
    const title = n.resolved ? `Reopened ${n.name}'s comment` : `Resolved ${n.name}'s comment`;
    say(title);
    toast({ title, action: { label: "Undo", onClick: () => (setNotes((xs) => xs.map((x) => (x.id === n.id ? { ...x, resolved: n.resolved } : x))), say("Undone.")) } });
  };
  const goPage = (p: HelpPage) => {
    setPage(p);
    if (p !== "comments") setNoteArticle(null);
  };

  /* ── Sidebar ── */
  const nav: SidebarNode[] = [
    { id: "articles", label: "Articles", href: "#/articles", icon: glyph(GLYPH.book), count: articles.length },
    { id: "missing", label: "Missing answers", href: "#/missing", icon: glyph(GLYPH.gap), count: missed.length },
    { id: "comments", label: "Reader comments", href: "#/comments", icon: glyph(GLYPH.chat), count: openNotes.length },
  ];
  const collGroup = {
    id: "coll",
    label: "Collections",
    collapsible: false,
    items: collections.map((c) => {
      const mine = articles.filter((a) => a.collection === c.id);
      const unpublished = mine.filter((a) => a.status !== "live").length;
      return { id: `coll:${c.id}`, label: c.name, href: `#/collection/${c.id}`, count: mine.length, mark: unpublished ? <span className="text-[10.5px] text-amber-700 dark:text-amber-400"><span aria-hidden="true">●</span><span className="sr-only">, {unpublished} not live</span></span> : undefined };
    }),
  };
  const active = page === "articles" && scope ? `coll:${scope}` : page;
  const pageLabel = page === "articles" ? (scope ? collName(scope) : "Articles") : page === "missing" ? "Missing answers" : "Reader comments";

  /* ── Articles page ── */
  const tabStop = ordered.some((a) => a.id === selected) ? selected : (ordered[0]?.id ?? null);
  const list = (
    <section aria-label={`${pageLabel} list`} className={cn("flex min-h-0 min-w-0 flex-col", mode === "phone" ? "flex-1" : "w-[min(320px,40%)] shrink-0 border-r border-border")}>
      <div className="space-y-2 border-b border-border/70 p-3">
        <h1 className="font-heading truncate text-[15px] font-semibold">
          {pageLabel} <span className="font-normal text-muted-foreground tabular-nums">{visible.length}</span>
        </h1>
        <label className="flex h-8 items-center gap-2 rounded-[9px] border border-border bg-background px-2.5 focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ring">
          {glyph(GLYPH.search, "size-3.5 text-muted-foreground")}
          <span className="sr-only">Search articles</span>
          <input ref={searchRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search titles and text" className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/80 [&::-webkit-search-cancel-button]:hidden" />
          <kbd className="hidden rounded border border-border px-1 text-[10.5px] text-muted-foreground sm:inline">/</kbd>
        </label>
        <SegmentedControl
          size="sm"
          aria-label="Status"
          value={status}
          onValueChange={(v) => setStatus(v as typeof status)}
          className="w-full"
          options={[
            { value: "all", label: "All" },
            { value: "live", label: "Live" },
            { value: "draft", label: "Drafts" },
            { value: "review", label: "Review" },
          ]}
        />
      </div>
      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-1.5 pb-3">
        {ordered.length ? (
          groups.map((g) => (
            <div key={g.id} data-coll={g.id}>
              <p id={`${uid}-g-${g.id}`} className="flex items-center justify-between px-2 pt-3 pb-1 text-[11.5px] text-muted-foreground">
                <span className="font-medium">{g.name}</span>
                <span className="tabular-nums">{g.items.length}</span>
              </p>
              <ul aria-labelledby={`${uid}-g-${g.id}`} className="space-y-0.5">
                {g.items.map((a) => {
                  const cur = a.id === selected && mode !== "phone";
                  return (
                    <li key={a.id} className={cn("group/row relative flex items-stretch rounded-[10px]", cur ? "bg-muted" : "hover:bg-muted/60", dragId === a.id && "z-10 bg-card shadow-[0_8px_24px_rgb(0_0_0/0.14)]")}>
                      <span aria-hidden="true" onPointerDown={(e) => startDrag(e, a.id)} className="grid w-5 shrink-0 cursor-grab touch-none place-items-center text-muted-foreground/60 opacity-0 group-hover/row:opacity-100 active:cursor-grabbing pointer-coarse:opacity-100">
                        {glyph(GLYPH.grip, "size-3.5")}
                      </span>
                      <button
                        type="button"
                        data-row={a.id}
                        tabIndex={a.id === tabStop ? 0 : -1}
                        aria-current={cur || undefined}
                        aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
                        onClick={() => select(a.id, "pointer")}
                        onKeyDown={(e) => onRowKey(e, a.id)}
                        className="min-w-0 flex-1 rounded-[8px] py-2 pr-2.5 text-left outline-none focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        <span className="block truncate text-[13px] font-medium">{a.title || "Untitled article"}</span>
                        <span className="mt-0.5 flex items-center justify-between gap-2">
                          <StatusLabel status={a.status} />
                          <span className="text-[11.5px] text-muted-foreground tabular-nums">{sum(a.views).toLocaleString("en-GB")} views</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        ) : (
          <div className="px-4 py-10 text-center">
            <p ref={emptyRef} tabIndex={-1} className="text-[13px] font-medium outline-none">
              {query ? "No articles match" : "Nothing here"}
            </p>
            <p className="mt-1 text-[12.5px] text-muted-foreground">{query ? "Every word has to appear in the article." : "Try another status or collection."}</p>
          </div>
        )}
      </div>
    </section>
  );

  const editor = open ? (
    <section aria-label="Article" className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex flex-wrap items-center gap-x-2 gap-y-2 border-b border-border/70 px-4 py-2.5">
        {mode === "phone" && <Button variant="ghost" size="sm" icon={glyph(GLYPH.back)} aria-label="Back to articles" onClick={back} className="-ml-1.5" />}
        <div className="flex min-w-[9rem] flex-1 items-center gap-2">
          <StatusLabel status={open.status} className="text-[12px]" />
          <span className="text-[12px] text-muted-foreground" aria-hidden="true">
            {saving[open.id] === "saving" ? "Saving…" : saving[open.id] === "saved" ? "Saved" : ""}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {open.status !== "live" && (
            <Button variant="ghost" size="sm" onClick={sendForReview}>
              {open.status === "review" ? "Back to draft" : "Ask for review"}
            </Button>
          )}
          <Button size="sm" variant={open.status === "live" ? "secondary" : "primary"} onClick={publish} className="min-w-[6.5rem]">
            {open.status === "live" ? "Unpublish" : "Publish"}
          </Button>
          <Button variant="ghost" size="sm" icon={glyph(GLYPH.panel)} aria-label="Article insights" aria-pressed={mode === "wide" ? insights : undefined} aria-haspopup={mode === "wide" ? undefined : "dialog"} onClick={() => setInsights((v) => !v)} />
        </div>
      </header>
      <div ref={editorRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
        <div key={open.id} className="motion-safe:animate-[su-help-articles-fade_var(--su-dur,180ms)_ease-out]">
          <ArticleEditor article={open} collectionName={collName(open.collection)} onChange={(p) => edit(open.id, p)} titleRef={titleRef} focusSection={(s) => (focusAfter.current = s ? { section: s } : { title: true })} />
        </div>
      </div>
    </section>
  ) : (
    <section aria-label="Article" className="grid min-h-0 flex-1 place-items-center p-6 text-center">
      <p className="text-[13px] text-muted-foreground">Pick an article to edit it.</p>
    </section>
  );

  const insightsBody = open ? <InsightsPanel article={open} openNotes={openNotes.filter((n) => n.article === open.id).length} onPatch={(p, t) => edit(open.id, p, t)} onShowNotes={() => (setNoteArticle(open.id), setNoteView("open"), setPage("comments"), setInsights(false))} /> : null;

  /* ── Missing answers page ── */
  const missingPage = (
    <div ref={pageRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
      <div className="mx-auto max-w-[44rem]">
        <h1 className="font-heading text-[16px] font-semibold">Missing answers</h1>
        <p className="mt-1 text-[13px] text-muted-foreground">What readers searched for in the last 30 days and found nothing. Start a draft from any of them.</p>
        {missed.length ? (
          <ul className="mt-4 divide-y divide-border/70 rounded-[14px] border border-border bg-card">
            {missedRows.map((r) => {
              const m = r.item;
              return (
                <RowShell key={r.key} row={r} inert={r.exiting || undefined}>
                  <div data-missed={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
                    <div className="min-w-0 flex-1 basis-48">
                      <p className="truncate text-[13.5px] font-medium">“{m.query}”</p>
                      <p className="text-[12px] text-muted-foreground tabular-nums">{m.count} searches</p>
                    </div>
                    <label className="sr-only" htmlFor={`${uid}-mc-${m.id}`}>
                      Collection for “{m.query}”
                    </label>
                    <Select id={`${uid}-mc-${m.id}`} size="sm" value={m.collection} onChange={(e) => setCollectionFor(m, e.target.value)} options={collections.map((c) => ({ value: c.id, label: c.name }))} className="w-44" />
                    <Button size="sm" variant="secondary" icon={glyph(GLYPH.plus)} onClick={() => draftFrom(m)} aria-label={`Start a draft for “${m.query}”`}>
                      Draft
                    </Button>
                  </div>
                </RowShell>
              );
            })}
          </ul>
        ) : (
          <p ref={emptyRef} tabIndex={-1} className="mt-6 text-[13px] text-muted-foreground outline-none">
            Every search found something. Nice.
          </p>
        )}
      </div>
    </div>
  );

  /* ── Comments page ── */
  const commentsPage = (
    <div ref={pageRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
      <div className="mx-auto max-w-[44rem]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-heading text-[16px] font-semibold">Reader comments</h1>
          <SegmentedControl
            size="sm"
            aria-label="Show"
            value={noteView}
            onValueChange={(v) => setNoteView(v as "open" | "resolved")}
            options={[
              { value: "open", label: `Open ${notes.filter((n) => !n.resolved).length}` },
              { value: "resolved", label: `Resolved ${notes.filter((n) => n.resolved).length}` },
            ]}
          />
        </div>
        {noteArticle && (
          <p className="mt-2 flex items-center gap-2 text-[12.5px] text-muted-foreground">
            On “{articles.find((a) => a.id === noteArticle)?.title}”
            <Button
              variant="quiet"
              size="sm"
              onClick={() => {
                // This button goes with the filter: focus moves to the Open / Resolved switch.
                focusAfter.current = { css: '[role=radiogroup][aria-label="Show"] [aria-checked=true]' };
                setNoteArticle(null);
              }}
            >
              Show all
            </Button>
          </p>
        )}
        {notesShown.length ? (
          <ul className="mt-4 space-y-2.5">
            {noteRows.map((r) => {
              const n = r.item;
              const art = articles.find((a) => a.id === n.article);
              return (
                <RowShell key={r.key} row={r} inert={r.exiting || undefined}>
                  <div data-note={n.id} className="rounded-[14px] border border-border bg-card px-4 py-3">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px]">
                      <span className="font-medium">{n.name}</span>
                      <span className={cn("inline-flex items-center gap-1", n.helpful ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>
                        {glyph(n.helpful ? GLYPH.check : GLYPH.close, "size-3.5")}
                        {n.helpful ? "Found it helpful" : "Not helpful"}
                      </span>
                      <span className="text-muted-foreground">· {n.when}</span>
                    </div>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed">{n.text}</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <Button
                        variant="quiet"
                        size="sm"
                        onClick={() => {
                          setPage("articles");
                          setScope(null);
                          setStatus("all");
                          setQuery("");
                          setSelected(n.article);
                          if (mode === "phone") setPane("editor");
                          focusAfter.current = { title: true };
                        }}
                      >
                        {art?.title ?? "Article"}
                      </Button>
                      <Button data-resolve size="xs" variant="secondary" icon={glyph(n.resolved ? GLYPH.back : GLYPH.check, "size-3.5")} onClick={() => resolve(n)}>
                        {n.resolved ? "Reopen" : "Resolve"}
                      </Button>
                    </div>
                  </div>
                </RowShell>
              );
            })}
          </ul>
        ) : (
          <p ref={emptyRef} tabIndex={-1} className="mt-6 text-[13px] text-muted-foreground outline-none">
            {noteView === "open" ? "No open comments. Every reader has been heard." : "Nothing resolved yet."}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className={cn(layout === "fill" ? "h-full min-h-0 [container-type:size]" : "min-h-dvh", className)}>
      <MotionStyle />
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        workspaces={[{ id: "help", name: `${product} Help`, description: `${articles.filter((a) => a.status === "live").length} live articles` }]}
        workspace="help"
        nav={nav}
        active={active}
        onSelect={(n) => {
          if (n.id.startsWith("coll:")) {
            setPage("articles");
            setScope(n.id.slice(5));
            if (mode === "phone") setPane("list");
          } else {
            goPage(n.id as HelpPage);
            if (n.id === "articles") {
              setScope(null);
              if (mode === "phone") setPane("list");
            }
          }
        }}
        groups={[collGroup]}
        breadcrumb={[{ label: `${product} Help` }, { label: pageLabel }]}
      >
        <div onKeyDown={onKey} className={cn("flex min-h-0 min-w-0", layout === "fill" ? "h-[calc(100cqh-3.5rem)]" : "h-[calc(100dvh-3.5rem)]")}>
          {page === "missing" ? (
            missingPage
          ) : page === "comments" ? (
            commentsPage
          ) : (
            <>
              {mode === "phone" ? (pane === "list" || !open ? list : editor) : list}
              {mode !== "phone" && editor}
              {mode === "wide" && insights && open && (
                <aside aria-label="Article insights" className="w-[300px] shrink-0 overflow-y-auto overscroll-contain border-l border-border">
                  {insightsBody}
                </aside>
              )}
            </>
          )}
        </div>
      </AppShell>
      <Sheet open={insights && mode !== "wide" && page === "articles" && !!open} onOpenChange={setInsights} title="Article insights" description={open?.title} bodyClassName="p-0">
        {mode !== "wide" && insightsBody}
      </Sheet>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
