"use client";
/**
 * AiCmsTemplate: the back office of a content site that uses AI, on the App Shell. A posts page (stats, what the
 * AI wants you to look at, a posts table with filter chips and bulk publish, schedule or archive), an editor
 * (toolbar, Markdown body, a side panel for cover, slug, description, tags and publish time, an autosave
 * indicator, a writing assistant on the selected text and an SEO tab), a media page with AI alt text and a
 * History sheet with Restore.
 *
 * It fetches nothing. Every AI call and every save is one of the stand-ins right below: they wait a moment and
 * answer. Replace each with a request to your own endpoint.
 */
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn, mergeRows } from "@/lib/some-uiux/utils";
import { AssetArt, ICON, Sparkle } from "./ai-cms-art";
import { DEFAULT_ASSETS, DEFAULT_POSTS, DEFAULT_REVISIONS, ME, NOW, SITE } from "./ai-cms-data";
import {
  STATUS_LABEL,
  ago,
  applyBulk,
  clock,
  diffSummary,
  fromLocalInput,
  postMedia,
  scoreLabel,
  seoChecks,
  seoScore,
  shortDate,
  slugify,
  toLocalInput,
  wordCount,
  wordDiff,
  type DiffPart,
  type MediaAsset,
  type Post,
  type PostStatus,
  type Revision,
  type SeoCheck,
} from "./ai-cms-utils";

export type { MediaAsset, Post, PostStatus, Revision } from "./ai-cms-utils";

/* ------------------------------------------------------------------------------------------------------------ */
/* Stand-ins: replace each with a request to your own endpoint.                                                 */
/* ------------------------------------------------------------------------------------------------------------ */

const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export type AssistMode = "rewrite" | "shorten" | "continue";

/** The writing assistant: gets the selected text and answers with its replacement. */
export async function demoAssist({ mode, text, post }: { mode: AssistMode; text: string; post: Post }): Promise<string> {
  await pause(700);
  const sentences = text.match(/[^.!?]+[.!?]*\s*/g) ?? [text];
  if (mode === "shorten") {
    if (sentences.length > 1) return sentences[0].trim();
    const words = text.trim().split(/\s+/);
    return words.length > 6 ? `${words.slice(0, Math.ceil(words.length * 0.6)).join(" ").replace(/[,;:]$/, "")}.` : text.trim();
  }
  if (mode === "continue") return `${text.trimEnd()} That is the part of ${post.title.toLowerCase().replace(/^(why|how) /, "")} we would keep if we started again.`;
  const plain = text
    .replace(/\bis not\b/g, "isn't")
    .replace(/\bvery\s+/gi, "")
    .replace(/\ba lot of\b/gi, "many")
    .replace(/\bin order to\b/gi, "to")
    .replace(/, and the smaller size is what changed/g, ". That smaller size changed")
    .replace(/\bwhich meant\b/g, "so");
  return plain === text ? `Put simply: ${text.trim().charAt(0).toLowerCase()}${text.trim().slice(1)}` : plain;
}

export type Suggestion = { field: "title" | "description" | "slug" | "body"; value: string } | { field: "alt"; alts: Record<string, string> };

/** The SEO panel's "Suggest fix": answers with a new value for the field the check is about. */
export async function demoSuggest({ check, post, assets }: { check: SeoCheck["id"]; post: Post; assets: MediaAsset[] }): Promise<Suggestion> {
  await pause(600);
  switch (check) {
    case "title":
      return { field: "title", value: post.suggestedTitle ?? `${post.title}: what we learned` };
    case "description": {
      const first = post.body.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/[#*_>[\]]|\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
      return { field: "description", value: post.suggestedDescription ?? (first.length > 150 ? `${first.slice(0, 147).trimEnd()}…` : first) };
    }
    case "slug":
      return { field: "slug", value: slugify(post.title) };
    case "headings": {
      const paras = post.body.split(/\n{2,}/);
      const mid = Math.max(1, Math.ceil(paras.length / 2));
      return { field: "body", value: ["## What happened", ...paras.slice(0, mid), "## What we learned", ...paras.slice(mid)].join("\n\n") };
    }
    case "links":
      return { field: "body", value: `${post.body.trimEnd()}\n\nRead more on [our blog](/blog) and in [the notes we cite](https://example.com/notes).` };
    case "alt": {
      const alts: Record<string, string> = {};
      for (const id of postMedia(post)) {
        const a = assets.find((x) => x.id === id);
        if (a && !a.alt) alts[id] = await onGenerateAlt(a);
      }
      return { field: "alt", alts };
    }
  }
}

const ALT_GUESS: Record<string, string> = {
  kitchen: "A bowl of apples and pears on a wooden kitchen table.",
};

/** Writes alt text for one picture. */
export async function onGenerateAlt(asset: MediaAsset): Promise<string> {
  await pause(800);
  if (asset.suggestedAlt) return asset.suggestedAlt;
  const key = Object.keys(ALT_GUESS).find((k) => asset.name.includes(k));
  if (key) return ALT_GUESS[key];
  const words = asset.name.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ");
  return `A picture of ${words}.`;
}

/** Saves a post (autosave and publish). */
export async function savePost(post: Post): Promise<void> {
  void post;
  await pause(400);
}

export type BulkAction = "publish" | "schedule" | "archive";

/** Publishes, schedules or archives the selected posts: the one callback of the posts table. */
export async function onBulkAction(action: BulkAction, ids: string[]): Promise<void> {
  void action;
  void ids;
  await pause(500);
}

/* ------------------------------------------------------------------------------------------------------------ */

export interface AiCmsTemplateProps {
  /** The posts of the table. Default: a fictional set. */
  posts?: Post[];
  /** The media of the library and of the cover picker. Default: generated pictures. */
  assets?: MediaAsset[];
  /** Replaces the content of the History sheet. Default: the revision history. */
  renderHistory?: (ctx: { draft: Post; postId: string }) => ReactNode;
  /** "page": the window scrolls and the sidebar and topbar stick. "fill": the page fills its parent and the main column scrolls. Default "page". */
  layout?: "page" | "fill";
  /** For a page shown inside another page: no second main or aside landmark. */
  embedded?: boolean;
  /** Prefixes the shell's landmark names so several previews on one page stay unique. */
  labelPrefix?: string;
  className?: string;
}

type View = { kind: "posts" } | { kind: "media" } | { kind: "post"; id: string; tab: "details" | "seo" };

const STATUS_TONE: Record<PostStatus, BadgeTone> = { draft: "neutral", review: "warning", scheduled: "info", published: "success", archived: "neutral" };

/** Last week's numbers, for the deltas of the stat cards. */
const LAST_WEEK = { published: 1, oldDrafts: 2, seo: 66, missingAlt: 5 };

const KEYFRAMES = `@keyframes su-cms-rise{from{opacity:0;transform:translateY(6px)}}@keyframes su-cms-slide{from{transform:translateX(100%)}}@keyframes su-cms-fade{from{opacity:0}}`;
const RISE = "animate-[su-cms-rise_180ms_ease-out] motion-reduce:animate-none";

const keepHere = (e: MouseEvent) => {
  if ((e.target as Element).closest?.("a[href^='#'], a[href^='/']")) e.preventDefault();
};

export function AiCmsTemplate({ posts: postsProp, assets: assetsProp, renderHistory, layout = "page", embedded, labelPrefix, className }: AiCmsTemplateProps) {
  const fill = layout === "fill";
  const [posts, setPosts] = useState<Post[]>(() => postsProp ?? DEFAULT_POSTS);
  const [assets, setAssets] = useState<MediaAsset[]>(() => assetsProp ?? DEFAULT_ASSETS);
  const [revisions, setRevisions] = useState<Record<string, Revision[]>>(() => (postsProp ? {} : DEFAULT_REVISIONS));
  // Posts and media that come after mount, or change outside, show here; what was edited here stays as it is.
  const [given, setGiven] = useState({ posts: postsProp, assets: assetsProp });
  if (given.posts !== postsProp || given.assets !== assetsProp) {
    setGiven({ posts: postsProp, assets: assetsProp });
    if (given.posts && postsProp) setPosts(mergeRows(posts, given.posts, postsProp, (mine) => mine));
    else if (given.posts !== postsProp) {
      setPosts(postsProp ?? DEFAULT_POSTS);
      setRevisions(postsProp ? {} : DEFAULT_REVISIONS);
    }
    if (given.assets && assetsProp) setAssets(mergeRows(assets, given.assets, assetsProp, (mine) => mine));
    else if (given.assets !== assetsProp) setAssets(assetsProp ?? DEFAULT_ASSETS);
  }
  const [view, setView] = useState<View>({ kind: "posts" });
  const [historyOpen, setHistoryOpen] = useState(false);

  // A virtual clock: the fixed NOW of the demo data plus the time since mount, so new edits read "just now".
  const t0 = useRef(0);
  useEffect(() => {
    t0.current = performance.now();
  }, []);
  const stamp = useCallback(() => NOW + Math.round(t0.current ? performance.now() - t0.current : 0), []);
  // The time on screen: it moves on with every click and edit.
  const [now, setNow] = useState(NOW);

  const updatePost = useCallback(
    (id: string, patch: Partial<Post>) => {
      setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
      setNow(stamp());
    },
    [stamp],
  );
  const updateAsset = useCallback((id: string, patch: Partial<MediaAsset>) => setAssets((as) => as.map((a) => (a.id === id ? { ...a, ...patch } : a))), []);

  const open = view.kind === "post" ? posts.find((p) => p.id === view.id) : undefined;
  const missingAlt = assets.filter((a) => !a.alt).length;

  const nav: SidebarNode[] = [
    { id: "posts", label: "Posts", href: "#/posts", icon: ICON.posts, count: posts.length },
    { id: "media", label: "Media", href: "#/media", icon: ICON.media, count: assets.length },
  ];
  const active = view.kind === "media" ? "media" : "posts";
  const crumbs = [{ label: SITE, href: "#/posts" }, ...(open ? [{ label: "Posts", href: "#/posts", onClick: () => setView({ kind: "posts" }) }, { label: open.title || "Untitled" }] : [{ label: active === "media" ? "Media" : "Posts" }])];

  const openPost = (id: string, tab: "details" | "seo" = "details") => {
    setHistoryOpen(false);
    setView({ kind: "post", id, tab });
  };

  const newPost = () => {
    const id = `post-${posts.length + 1}-${Math.round(stamp() % 100000)}`;
    setPosts((ps) => [{ id, title: "", slug: "", status: "draft", author: ME.name, tags: [], updatedAt: stamp(), body: "" }, ...ps]);
    openPost(id);
  };

  return (
    <div
      onClickCapture={keepHere}
      // Not in the capture phase: a render between the two phases would undo the click on a checkbox.
      onClick={() => setNow(stamp())}
      className={cn("relative", fill && "h-full overflow-hidden", className)}
    >
      <style>{KEYFRAMES}</style>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        className={cn(fill && "h-full")}
        nav={nav}
        active={active}
        onSelect={(n) => {
          setHistoryOpen(false);
          setView(n.id === "media" ? { kind: "media" } : { kind: "posts" });
        }}
        onHome={() => setView({ kind: "posts" })}
        breadcrumb={crumbs}
        mobileBelow={embedded ? 100_000 : undefined}
        actions={
          <button
            type="button"
            aria-label="Search posts"
            className="grid size-8 place-items-center rounded-[9px] text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 [&_svg]:size-4"
          >
            {ICON.search}
          </button>
        }
        user={
          <button
            type="button"
            aria-label={`Account: ${ME.name}`}
            className="grid size-8 place-items-center rounded-full border bg-background text-[11.5px] font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            {ME.initials}
          </button>
        }
      >
        {view.kind === "posts" && (
          <PostsPage
            posts={posts}
            assets={assets}
            now={now}
            stamp={stamp}
            onOpen={openPost}
            onNew={newPost}
            onMedia={() => setView({ kind: "media" })}
            setPosts={setPosts}
            updatePost={updatePost}
            updateAsset={updateAsset}
          />
        )}
        {view.kind === "media" && <MediaPage assets={assets} missing={missingAlt} updateAsset={updateAsset} />}
        {view.kind === "post" && open && (
          <EditorPage
            key={open.id}
            post={open}
            assets={assets}
            tab={view.tab}
            onTab={(tab) => setView({ kind: "post", id: open.id, tab })}
            now={now}
            stamp={stamp}
            onBack={() => setView({ kind: "posts" })}
            onChange={(patch) => updatePost(open.id, patch)}
            updateAsset={updateAsset}
            onAutosave={(p) =>
              setRevisions((r) => {
                const list = r[p.id] ?? [];
                const rev: Revision = { id: `a${stamp()}`, at: stamp(), by: ME.name, label: "Autosave", title: p.title, body: p.body };
                // One autosave per editing session: the latest replaces the previous one.
                return { ...r, [p.id]: list[0]?.label === "Autosave" && list[0].id.startsWith("a") ? [rev, ...list.slice(1)] : [rev, ...list] };
              })
            }
            onHistory={() => setHistoryOpen(true)}
          />
        )}
      </AppShell>
      {open && historyOpen && (
        <HistorySheet fixed={!fill} onClose={() => setHistoryOpen(false)}>
          {renderHistory ? (
            renderHistory({ draft: open, postId: open.id })
          ) : (
            <RevisionHistory
              draft={open}
              revisions={revisions[open.id] ?? []}
              now={now}
              onRestore={(rev) => {
                updatePost(open.id, { title: rev.title, body: rev.body, updatedAt: stamp() });
                setRevisions((r) => ({ ...r, [open.id]: [{ id: `r${stamp()}`, at: stamp(), by: ME.name, label: `Restored ${rev.label.toLowerCase()}`, title: rev.title, body: rev.body }, ...(r[open.id] ?? [])] }));
                setHistoryOpen(false);
              }}
            />
          )}
        </HistorySheet>
      )}
    </div>
  );
}

export default AiCmsTemplate;

/* ------------------------------------------------------------------------------------------------------------ */
/* Posts page                                                                                                   */
/* ------------------------------------------------------------------------------------------------------------ */

type Need =
  | { kind: "alt"; post: Post; asset: MediaAsset; count: number }
  | { kind: "title"; post: Post; score: number; value: string }
  | { kind: "description"; post: Post; value: string };

function needsOf(posts: Post[], assets: MediaAsset[]): Need[] {
  const alt: Need[] = [];
  const rest: Need[] = [];
  for (const p of posts) {
    if (p.status === "archived") continue;
    const missing = postMedia(p)
      .map((id) => assets.find((a) => a.id === id))
      .filter((a): a is MediaAsset => !!a && !a.alt);
    const ready = missing.find((a) => a.suggestedAlt);
    if (ready) alt.push({ kind: "alt", post: p, asset: ready, count: missing.length });
    if (p.suggestedTitle) rest.push({ kind: "title", post: p, score: seoScore(seoChecks(p, assets)), value: p.suggestedTitle });
    if (p.suggestedDescription) rest.push({ kind: "description", post: p, value: p.suggestedDescription });
  }
  return [...alt, ...rest];
}

function Delta({ value, goodWhen }: { value: number; goodWhen: "up" | "down" }) {
  if (!value) return null;
  const good = goodWhen === "up" ? value > 0 : value < 0;
  return <span className={cn("text-[12.5px] font-medium tabular-nums", good ? "text-[#15803d] dark:text-[#4ade80]" : "text-[#dc2626] dark:text-[#f87171]")}>{value > 0 ? `+${value}` : value}</span>;
}

function StatCard({ label, value, delta, goodWhen, caption }: { label: string; value: number; delta: number; goodWhen: "up" | "down"; caption: string }) {
  return (
    <div className="flex min-w-0 flex-col rounded-xl border bg-card px-3.5 pt-2.5 pb-2.5">
      <dt className="truncate text-[13px] leading-[22px] text-muted-foreground">{label}</dt>
      <dd className="flex items-baseline gap-1.5">
        <span className="text-[22px] leading-7 font-semibold tabular-nums tracking-[-0.01em]">{value}</span>
        <Delta value={delta} goodWhen={goodWhen} />
      </dd>
      <dd className="mt-px truncate text-[12.5px] leading-5 text-muted-foreground">{caption}</dd>
    </div>
  );
}

function PostsPage({
  posts,
  assets,
  now,
  stamp,
  onOpen,
  onNew,
  onMedia,
  setPosts,
  updatePost,
  updateAsset,
}: {
  posts: Post[];
  assets: MediaAsset[];
  now: number;
  stamp: () => number;
  onOpen: (id: string, tab?: "details" | "seo") => void;
  onNew: () => void;
  onMedia: () => void;
  setPosts: (fn: (ps: Post[]) => Post[]) => void;
  updatePost: (id: string, patch: Partial<Post>) => void;
  updateAsset: (id: string, patch: Partial<MediaAsset>) => void;
}) {
  const week = 7 * 24 * 60 * 60_000;
  const published = posts.filter((p) => p.status === "published" && p.publishAt && p.publishAt >= NOW - week).length;
  const oldDrafts = posts.filter((p) => p.status === "draft" && p.updatedAt < NOW - week).length;
  const openPosts = posts.filter((p) => p.status !== "published" && p.status !== "archived");
  const seo = openPosts.length ? Math.round(openPosts.reduce((s, p) => s + seoScore(seoChecks(p, assets)), 0) / openPosts.length) : 0;
  const used = new Set(posts.filter((p) => p.status !== "archived").flatMap((p) => postMedia(p)));
  const missingAlt = assets.filter((a) => used.has(a.id) && !a.alt).length;
  const needs = needsOf(posts, assets);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col px-5 pt-[22px] pb-10 @container">
      <header className="flex items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-[18px] leading-7 font-semibold tracking-[-0.01em]">Posts</h1>
          <p className="text-[13.5px] leading-[22px] text-muted-foreground">Everything written for {SITE}, from first draft to published.</p>
        </div>
        <Button size="sm" icon={ICON.plus} onClick={onNew}>
          New post
        </Button>
      </header>

      <dl className="mt-8 grid grid-cols-2 gap-2.5 @4xl:grid-cols-4">
        <StatCard label="Published this week" value={published} delta={published - LAST_WEEK.published} goodWhen="up" caption="posts that went live" />
        <StatCard label="Drafts over a week old" value={oldDrafts} delta={oldDrafts - LAST_WEEK.oldDrafts} goodWhen="down" caption="waiting for an edit" />
        <StatCard label="Average SEO score" value={seo} delta={seo - LAST_WEEK.seo} goodWhen="up" caption="across the open posts" />
        <StatCard label="Images without alt text" value={missingAlt} delta={missingAlt - LAST_WEEK.missingAlt} goodWhen="down" caption="readers who cannot see them miss out" />
      </dl>

      {needs.length > 0 && (
        <section aria-labelledby="cms-needs" className="mt-4 rounded-xl border border-[color-mix(in_srgb,var(--foreground)_22%,transparent)] bg-[color-mix(in_srgb,var(--foreground)_2.5%,var(--background))] p-3">
          <div className="flex items-center gap-2.5 px-1 pt-0 pb-[11px]">
            <Sparkle className="size-4" />
            <h2 id="cms-needs" className="text-[14px] font-semibold">
              AI needs you
            </h2>
            <span className="text-[13px] text-muted-foreground">{needs.length} to look at</span>
          </div>
          <ul className="grid grid-cols-1 gap-2.5 @xl:grid-cols-2">
            {needs.map((n) => (
              <NeedCard
                key={`${n.kind}-${n.post.id}`}
                need={n}
                onApply={() => {
                  if (n.kind === "alt") updateAsset(n.asset.id, { alt: n.asset.suggestedAlt, suggestedAlt: undefined });
                  if (n.kind === "title") updatePost(n.post.id, { title: n.value, suggestedTitle: undefined, updatedAt: stamp() });
                  if (n.kind === "description") updatePost(n.post.id, { description: n.value, suggestedDescription: undefined, updatedAt: stamp() });
                }}
                onReview={() => (n.kind === "alt" ? onMedia() : onOpen(n.post.id, "seo"))}
              />
            ))}
          </ul>
        </section>
      )}

      <PostsTable posts={posts} now={now} stamp={stamp} onOpen={onOpen} setPosts={setPosts} />
    </div>
  );
}

function NeedCard({ need, onApply, onReview }: { need: Need; onApply: () => void; onReview: () => void }) {
  const [busy, setBusy] = useState(false);
  const sub =
    need.kind === "alt" ? `${need.count} image${need.count === 1 ? "" : "s"} without alt text` : need.kind === "title" ? `SEO score ${need.score}` : "Scheduled without a description";
  return (
    <li className="flex min-w-0 flex-col rounded-[10px] border bg-card px-3 py-2.5">
      <div className="flex min-w-0 items-start gap-3.5">
        <span className="mt-0.5 grid size-4 shrink-0 place-items-center text-muted-foreground [&_svg]:size-3.5">{need.kind === "alt" ? ICON.image : ICON.search}</span>
        <div className="min-w-0">
          <p className="truncate text-[13px] leading-[18px] font-medium">{need.post.title}</p>
          <p className="text-[12.5px] leading-[18px] text-muted-foreground">{sub}</p>
        </div>
      </div>
      <div className="mt-2.5 border-l-2 border-[color-mix(in_srgb,var(--foreground)_18%,transparent)] pl-2.5">
        <p className="text-[11.5px] leading-[17px] text-muted-foreground">{need.kind === "alt" ? "Suggested alt text" : need.kind === "title" ? "Proposed title" : "Proposed description"}</p>
        {need.kind === "title" && <p className="text-[12.5px] leading-[17px] text-muted-foreground line-through">{need.post.title}</p>}
        <p className="text-[12.5px] leading-[17px]">{need.kind === "alt" ? need.asset.suggestedAlt : need.value}</p>
      </div>
      <div className="mt-2 flex items-center gap-1">
        <Button
          size="sm"
          loading={busy}
          onClick={async () => {
            setBusy(true);
            if (need.kind !== "alt") await savePost(need.post);
            setBusy(false);
            onApply();
          }}
        >
          Apply
        </Button>
        <Button size="sm" variant="ghost" onClick={onReview} className="text-muted-foreground">
          Review
        </Button>
      </div>
    </li>
  );
}

type Filter = "all" | PostStatus;
const FILTERS: Filter[] = ["all", "draft", "review", "scheduled", "published", "archived"];

function PostsTable({ posts, now, stamp, onOpen, setPosts }: { posts: Post[]; now: number; stamp: () => number; onOpen: (id: string) => void; setPosts: (fn: (ps: Post[]) => Post[]) => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState<BulkAction | null>(null);
  const [notice, setNotice] = useState("");
  const rows = filter === "all" ? posts.filter((p) => p.status !== "archived") : posts.filter((p) => p.status === filter);
  const ids = rows.map((r) => r.id);
  const chosen = selected.filter((id) => ids.includes(id));
  const all = ids.length > 0 && chosen.length === ids.length;

  const bulk = async (action: BulkAction) => {
    setBusy(action);
    await onBulkAction(action, chosen);
    setPosts((ps) => applyBulk(ps, chosen, action, stamp()));
    const n = chosen.length;
    setNotice(`${n} post${n === 1 ? "" : "s"} ${action === "publish" ? "published" : action === "schedule" ? "scheduled" : "archived"}`);
    setSelected([]);
    setBusy(null);
  };

  return (
    <section aria-labelledby="cms-all" className="mt-8 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="cms-all" className="text-[15px] font-semibold">
          All posts
        </h2>
        <span aria-live="polite" className="text-[12.5px] text-muted-foreground">
          {notice}
        </span>
      </div>
      <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => {
          const count = f === "all" ? posts.filter((p) => p.status !== "archived").length : posts.filter((p) => p.status === f).length;
          return (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-[12.5px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
                filter === f ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {f === "all" ? "All" : STATUS_LABEL[f]}
              <span className="tabular-nums opacity-70">{count}</span>
            </button>
          );
        })}
      </div>

      {chosen.length > 0 && (
        <div role="toolbar" aria-label="Bulk actions" className="flex flex-wrap items-center gap-1.5 rounded-[10px] border bg-muted/50 px-2.5 py-1.5">
          <span className="mr-1 text-[13px] font-medium">{chosen.length} selected</span>
          <Button size="sm" icon={ICON.send} loading={busy === "publish"} disabled={!!busy && busy !== "publish"} onClick={() => bulk("publish")}>
            Publish
          </Button>
          <Button size="sm" variant="secondary" icon={ICON.calendar} loading={busy === "schedule"} disabled={!!busy && busy !== "schedule"} onClick={() => bulk("schedule")}>
            Schedule
          </Button>
          <Button size="sm" variant="secondary" icon={ICON.archive} loading={busy === "archive"} disabled={!!busy && busy !== "archive"} onClick={() => bulk("archive")}>
            Archive
          </Button>
          <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setSelected([])}>
            Clear
          </Button>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[620px] border-collapse text-left text-[13px]">
          <thead className="border-b bg-muted/40 text-[12.5px] text-muted-foreground">
            <tr>
              <th scope="col" className="w-10 py-2.5 pl-3.5 font-normal">
                <Checkbox
                  size="sm"
                  aria-label="Select all"
                  checked={all}
                  indeterminate={chosen.length > 0 && !all}
                  onChange={() => setSelected(all ? [] : ids)}
                />
              </th>
              <th scope="col" className="py-2.5 pr-3 font-normal">
                Title
              </th>
              <th scope="col" className="py-2.5 pr-3 font-normal">
                Status
              </th>
              <th scope="col" className="py-2.5 pr-3 font-normal">
                Author
              </th>
              <th scope="col" className="py-2.5 pr-3 font-normal">
                Tags
              </th>
              <th scope="col" className="py-2.5 pr-3.5 text-right font-normal">
                Last edit
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((p) => {
              const on = chosen.includes(p.id);
              return (
                <tr key={p.id} className={cn("hover:bg-muted/40", on && "bg-muted/50")}>
                  <td className="py-2.5 pl-3.5 align-top">
                    <Checkbox size="sm" aria-label={`Select ${p.title || "Untitled"}`} checked={on} onChange={() => setSelected(on ? chosen.filter((x) => x !== p.id) : [...chosen, p.id])} className="mt-0.5" />
                  </td>
                  <td className="max-w-[260px] py-2.5 pr-3">
                    <button type="button" onClick={() => onOpen(p.id)} className="block max-w-full truncate text-left font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50">
                      {p.title || "Untitled"}
                    </button>
                    <span className="block truncate font-mono text-[11.5px] text-muted-foreground">/{p.slug}</span>
                  </td>
                  <td className="py-2.5 pr-3 align-top">
                    <Badge tone={STATUS_TONE[p.status]} dot size="sm" variant={p.status === "archived" ? "outline" : "soft"}>
                      {STATUS_LABEL[p.status]}
                    </Badge>
                    {p.status === "scheduled" && p.publishAt && <span className="mt-0.5 block font-mono text-[11px] whitespace-nowrap text-muted-foreground">{shortDate(p.publishAt)}</span>}
                  </td>
                  <td className="py-2.5 pr-3 align-top whitespace-nowrap">{p.author}</td>
                  <td className="py-2.5 pr-3 align-top">
                    <span className="flex flex-wrap gap-1">
                      {p.tags.map((t) => (
                        <span key={t} className="rounded-md bg-muted px-1.5 py-0.5 text-[11.5px] text-muted-foreground">
                          {t}
                        </span>
                      ))}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3.5 text-right align-top whitespace-nowrap text-muted-foreground tabular-nums">{ago(p.updatedAt, now)}</td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-muted-foreground">
                  No posts here.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------------------ */
/* Editor                                                                                                       */
/* ------------------------------------------------------------------------------------------------------------ */

function ScoreRing({ score, size = 20 }: { score: number; size?: number }) {
  const r = size / 2 - 2;
  const c = 2 * Math.PI * r;
  const tone = score >= 80 ? "#16a34a" : score >= 50 ? "#d97706" : "#dc2626";
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={size > 30 ? 4 : 2} className="text-muted" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tone} strokeWidth={size > 30 ? 4 : 2} strokeLinecap="round" strokeDasharray={`${(c * score) / 100} ${c}`} />
    </svg>
  );
}

/** What each formatting button puts around the selection; `block` puts it before every line. */
const FORMATS: { label: string; icon: ReactNode; before: string; after: string; block?: boolean }[] = [
  { label: "Bold", icon: ICON.bold, before: "**", after: "**" },
  { label: "Italic", icon: ICON.italic, before: "_", after: "_" },
  { label: "Heading", icon: ICON.heading, before: "## ", after: "", block: true },
  { label: "List", icon: ICON.list, before: "- ", after: "", block: true },
  { label: "Quote", icon: ICON.quote, before: "> ", after: "", block: true },
  { label: "Link", icon: ICON.link, before: "[", after: "](https://)" },
];

type Save = { state: "idle" } | { state: "saving" } | { state: "saved"; at: number };
type Assist = { mode: AssistMode; start: number; end: number; before: string; after?: string; parts?: DiffPart[] };

function EditorPage({
  post,
  assets,
  tab,
  onTab,
  now,
  stamp,
  onBack,
  onChange,
  updateAsset,
  onAutosave,
  onHistory,
}: {
  post: Post;
  assets: MediaAsset[];
  tab: "details" | "seo";
  onTab: (t: "details" | "seo") => void;
  now: number;
  stamp: () => number;
  onBack: () => void;
  onChange: (patch: Partial<Post>) => void;
  updateAsset: (id: string, patch: Partial<MediaAsset>) => void;
  onAutosave: (p: Post) => void;
  onHistory: () => void;
}) {
  const [save, setSave] = useState<Save>({ state: "idle" });
  const [publishing, setPublishing] = useState(false);
  const [sel, setSel] = useState<{ start: number; end: number }>({ start: 0, end: 0 });
  const [assist, setAssist] = useState<Assist | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(post);
  const autosaved = useRef(onAutosave);
  useEffect(() => {
    latest.current = post;
    autosaved.current = onAutosave;
  });
  // Leaving within the pause before an autosave saves at once.
  useEffect(
    () => () => {
      if (timer.current === undefined) return;
      clearTimeout(timer.current);
      timer.current = undefined;
      const last = latest.current;
      savePost(last).then(() => autosaved.current(last), () => undefined);
    },
    [],
  );

  const checks = seoChecks(post, assets);
  const score = seoScore(checks);

  const edit = (patch: Partial<Post>) => {
    onChange({ ...patch, updatedAt: stamp() });
    setSave({ state: "saving" });
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      timer.current = undefined;
      await savePost(latest.current);
      onAutosave(latest.current);
      setSave({ state: "saved", at: stamp() });
    }, 700);
  };

  // Grow the body with its text.
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [post.body]);

  const readSel = () => {
    const el = area.current;
    if (el) setSel({ start: el.selectionStart, end: el.selectionEnd });
  };

  const wrap = (before: string, after: string, block = false) => {
    const el = area.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const body = post.body;
    let next: string;
    let caret: [number, number];
    if (block) {
      const ls = body.lastIndexOf("\n", s - 1) + 1;
      const lines = body.slice(ls, e).split("\n").map((l) => before + l);
      const joined = lines.join("\n");
      next = body.slice(0, ls) + joined + body.slice(e);
      caret = [ls, ls + joined.length];
    } else {
      next = body.slice(0, s) + before + body.slice(s, e) + after + body.slice(e);
      caret = [s + before.length, e + before.length];
    }
    edit({ body: next });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(...caret);
      readSel();
    });
  };

  const ask = async (mode: AssistMode) => {
    const { start, end } = sel;
    const before = post.body.slice(start, end);
    if (!before.trim()) return;
    setAssist({ mode, start, end, before });
    const after = await demoAssist({ mode, text: before, post });
    setAssist((a) => (a && a.start === start && a.end === end && a.mode === mode ? { ...a, after, parts: wordDiff(before, after) } : a));
  };

  const accept = () => {
    if (!assist?.after) return;
    const { start, end, after } = assist;
    // The body may have moved under the card; only replace if the selected text is still there.
    if (post.body.slice(start, end) === assist.before) edit({ body: post.body.slice(0, start) + after + post.body.slice(end) });
    setAssist(null);
    requestAnimationFrame(() => {
      area.current?.focus();
      area.current?.setSelectionRange(start, start + after.length);
      readSel();
    });
  };

  const hasSel = sel.end > sel.start;
  const words = wordCount(post.body);

  return (
    <div className="flex w-full flex-col @container">
      <div className="sticky top-14 z-20 flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-[color-mix(in_srgb,var(--background)_92%,transparent)] px-4 py-2.5 backdrop-blur-md">
        <Button size="sm" variant="ghost" icon={ICON.back} onClick={onBack} className="-ml-1.5">
          Posts
        </Button>
        <Badge tone={STATUS_TONE[post.status]} dot size="sm">
          {STATUS_LABEL[post.status]}
        </Badge>
        <button type="button" onClick={() => onTab("seo")} className="inline-flex items-center gap-1.5 rounded-md text-[13px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50">
          <ScoreRing score={score} />
          SEO {score}
        </button>
        <span aria-live="polite" className="text-[12.5px] text-muted-foreground">
          {save.state === "saving" ? "Saving…" : save.state === "saved" ? `Saved ${ago(save.at, now)}` : "No changes yet"}
        </span>
        <div className="ml-auto flex items-center gap-1.5">
          <Button size="sm" variant="secondary" icon={ICON.history} onClick={onHistory}>
            History
          </Button>
          <Button
            size="sm"
            loading={publishing}
            disabled={post.status === "published"}
            onClick={async () => {
              setPublishing(true);
              const at = stamp();
              // Publishing saves the last words too. An autosave after it would put the draft back.
              clearTimeout(timer.current);
              timer.current = undefined;
              const scheduled = post.publishAt && post.publishAt > at;
              await savePost({ ...post, status: scheduled ? "scheduled" : "published" });
              onChange({ status: scheduled ? "scheduled" : "published", publishAt: post.publishAt && scheduled ? post.publishAt : at, updatedAt: at });
              setSave({ state: "saved", at: stamp() });
              setPublishing(false);
            }}
          >
            {post.status === "published" ? "Published" : post.publishAt && post.publishAt > now ? "Schedule" : "Publish"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 px-5 py-6 @3xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-3">
          <input
            aria-label="Title"
            value={post.title}
            placeholder="Untitled"
            onChange={(e) => edit({ title: e.target.value })}
            className="w-full bg-transparent text-[22px] leading-8 font-semibold tracking-[-0.01em] outline-none placeholder:text-muted-foreground/60"
          />
          <div role="toolbar" aria-label="Formatting and assistant" className="flex flex-wrap items-center gap-0.5 text-muted-foreground">
            {FORMATS.map(({ label, icon, before, after, block }) => (
              <Button key={label} size="xs" variant="ghost" icon={icon} aria-label={label} title={label} onMouseDown={(e) => e.preventDefault()} onClick={() => wrap(before, after, block)} />
            ))}
            <span aria-hidden="true" className="mx-1.5 h-4 w-px bg-border" />
            <Sparkle className="mr-0.5 size-3.5" />
            {(["rewrite", "shorten", "continue"] as const).map((m) => (
              <Button key={m} size="xs" variant="ghost" disabled={!hasSel || (!!assist && !assist.after)} onMouseDown={(e) => e.preventDefault()} onClick={() => ask(m)} className="capitalize">
                {m}
              </Button>
            ))}
            <span className="ml-auto text-[12.5px] tabular-nums">
              {words} words · {Math.max(1, Math.round(words / 220))} min read
            </span>
          </div>

          {assist && (
            <div role="status" className={cn("rounded-xl border bg-card p-3.5 shadow-sm", assist.after && RISE)}>
              <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
                <Sparkle className="size-3.5" />
                <span className="font-medium text-foreground capitalize">{assist.mode}</span>
                <span>{assist.parts ? diffSummary(assist.parts) : "Writing…"}</span>
              </div>
              {assist.parts ? (
                <>
                  <p className="mt-2 text-[14px] leading-6">
                    {assist.parts.map((p, i) =>
                      p.op === "same" ? (
                        <span key={i}>{p.text}</span>
                      ) : p.op === "del" ? (
                        <del key={i} className="text-[#dc2626] decoration-[#dc2626]/70 dark:text-[#f87171]">
                          {p.text}
                        </del>
                      ) : (
                        <ins key={i} className="bg-[#16a34a]/12 text-[#15803d] no-underline dark:text-[#4ade80]">
                          {p.text}
                        </ins>
                      ),
                    )}
                  </p>
                  <div className="mt-3 flex gap-1.5">
                    <Button size="sm" onClick={accept}>
                      Accept
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setAssist(null)}>
                      Undo
                    </Button>
                  </div>
                </>
              ) : (
                <p className="mt-2 h-5 w-2/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
              )}
            </div>
          )}

          <textarea
            ref={area}
            aria-label="Body, Markdown"
            value={post.body}
            placeholder="Start writing. Markdown works: ## for a heading, - for a list."
            onChange={(e) => edit({ body: e.target.value })}
            onSelect={readSel}
            onKeyUp={readSel}
            onMouseUp={readSel}
            rows={10}
            className="min-h-[240px] w-full resize-none overflow-hidden rounded-xl border bg-card px-4 py-3.5 text-[14.5px] leading-7 outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </div>

        <aside aria-label="Post settings" className="flex min-w-0 flex-col gap-4 @3xl:sticky @3xl:top-[7.5rem] @3xl:self-start">
          <SegmentedControl
            aria-label="Panel"
            size="sm"
            value={tab}
            onValueChange={(v) => onTab(v as "details" | "seo")}
            options={[
              { value: "details", label: "Details" },
              { value: "seo", label: `SEO ${score}` },
            ]}
            className="w-full [&>*]:flex-1"
          />
          {tab === "details" ? (
            <DetailsPanel post={post} assets={assets} edit={edit} />
          ) : (
            <SeoPanel post={post} assets={assets} checks={checks} score={score} edit={edit} updateAsset={updateAsset} />
          )}
        </aside>
      </div>
    </div>
  );
}

const FIELD = "w-full rounded-[9px] border bg-background px-2.5 py-1.5 text-[13px] outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="flex items-baseline justify-between text-[12.5px] font-medium">
        {label}
        {hint && <span className="font-normal text-muted-foreground tabular-nums">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

function DetailsPanel({ post, assets, edit }: { post: Post; assets: MediaAsset[]; edit: (p: Partial<Post>) => void }) {
  const [picking, setPicking] = useState(false);
  const [tag, setTag] = useState("");
  const cover = assets.find((a) => a.id === post.coverId);
  const addTag = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || !tag.trim()) return;
    e.preventDefault();
    if (!post.tags.includes(tag.trim())) edit({ tags: [...post.tags, tag.trim()] });
    setTag("");
  };
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <span className="text-[12.5px] font-medium">Cover</span>
        <div className="relative aspect-[16/9] overflow-hidden rounded-xl border bg-muted">
          {cover ? <AssetArt asset={cover} /> : <span className="grid size-full place-items-center text-[12.5px] text-muted-foreground">No cover</span>}
        </div>
        <div className="flex gap-1.5">
          <Button size="sm" variant="secondary" aria-expanded={picking} onClick={() => setPicking((v) => !v)}>
            {cover ? "Change cover" : "Choose cover"}
          </Button>
          {cover && (
            <Button size="sm" variant="ghost" onClick={() => edit({ coverId: undefined })}>
              Remove
            </Button>
          )}
        </div>
        {picking && (
          <ul aria-label="Pick a cover" className={cn("grid grid-cols-4 gap-1.5 rounded-xl border p-1.5", RISE)}>
            {assets.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  aria-label={a.name}
                  aria-pressed={a.id === post.coverId}
                  onClick={() => {
                    edit({ coverId: a.id });
                    setPicking(false);
                  }}
                  className={cn("block aspect-square w-full overflow-hidden rounded-md outline-none ring-offset-1 ring-offset-background focus-visible:ring-2 focus-visible:ring-ring", a.id === post.coverId && "ring-2 ring-foreground")}
                >
                  <AssetArt asset={a} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Field label="Slug">
        <div className="flex items-center rounded-[9px] border bg-background pl-2.5 text-[13px] focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
          <span className="text-muted-foreground">/</span>
          <input value={post.slug} onChange={(e) => edit({ slug: e.target.value })} className="w-full bg-transparent py-1.5 pr-2.5 font-mono text-[12.5px] outline-none" />
        </div>
      </Field>
      <Field label="Description" hint={`${(post.description ?? "").length} / 160`}>
        <textarea rows={3} value={post.description ?? ""} onChange={(e) => edit({ description: e.target.value })} className={cn(FIELD, "resize-none leading-5")} />
      </Field>
      <Field label="Tags">
        <div className="flex flex-wrap items-center gap-1 rounded-[9px] border bg-background p-1.5">
          {post.tags.map((t) => (
            <Badge key={t} size="sm" onRemove={() => edit({ tags: post.tags.filter((x) => x !== t) })}>
              {t}
            </Badge>
          ))}
          <input value={tag} onChange={(e) => setTag(e.target.value)} onKeyDown={addTag} placeholder="Add a tag" className="min-w-20 flex-1 bg-transparent px-1 text-[13px] outline-none" />
        </div>
      </Field>
      <Field label="Publish time" hint="UTC">
        <input
          type="datetime-local"
          value={post.publishAt ? toLocalInput(post.publishAt) : ""}
          onChange={(e) => edit({ publishAt: e.target.value ? fromLocalInput(e.target.value) : undefined })}
          className={FIELD}
        />
      </Field>
      <Field label="Status">
        <select value={post.status} onChange={(e) => edit({ status: e.target.value as PostStatus })} className={FIELD}>
          {(Object.keys(STATUS_LABEL) as PostStatus[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </Field>
      <p className="text-[12px] text-muted-foreground">By {post.author}</p>
    </div>
  );
}

function SeoPanel({
  post,
  assets,
  checks,
  score,
  edit,
  updateAsset,
}: {
  post: Post;
  assets: MediaAsset[];
  checks: SeoCheck[];
  score: number;
  edit: (p: Partial<Post>) => void;
  updateAsset: (id: string, patch: Partial<MediaAsset>) => void;
}) {
  const [busy, setBusy] = useState<SeoCheck["id"] | null>(null);
  const [proposal, setProposal] = useState<{ check: SeoCheck["id"]; s: Suggestion } | null>(null);
  const apply = () => {
    if (!proposal) return;
    const { s } = proposal;
    if (s.field === "alt") for (const [id, alt] of Object.entries(s.alts)) updateAsset(id, { alt, suggestedAlt: undefined });
    else edit({ [s.field]: s.value, ...(s.field === "title" ? { suggestedTitle: undefined } : s.field === "description" ? { suggestedDescription: undefined } : {}) });
    setProposal(null);
  };
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="relative grid place-items-center">
          <ScoreRing score={score} size={48} />
          <span className="absolute text-[12.5px] font-medium tabular-nums">{score}</span>
        </span>
        <div>
          <p className="text-[14px] font-semibold">SEO score</p>
          <p className="text-[13px] text-muted-foreground">{scoreLabel(score)}</p>
        </div>
      </div>
      <div className="rounded-xl border bg-card p-3">
        <p className="truncate text-[12px] text-muted-foreground">lanternstudio.com › blog › {post.slug || "…"}</p>
        <p className="mt-0.5 truncate text-[15px] leading-6 font-medium text-[#1a56db] dark:text-[#8ab4f8]">{post.title || "Untitled"}</p>
        <p className={cn("line-clamp-2 text-[12.5px] leading-5", post.description ? "text-muted-foreground" : "text-muted-foreground/70 italic")}>
          {post.description || "No description. A search engine will pick a line from the post."}
        </p>
      </div>
      <ul className="divide-y">
        {checks.map((c) => (
          <li key={c.id} className="flex flex-col gap-2 py-2.5">
            <div className="flex items-start gap-2.5">
              <span
                className={cn(
                  "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full [&_svg]:size-3",
                  c.ok ? "bg-[#16a34a]/15 text-[#16a34a]" : c.warn ? "bg-[#d97706]/15 text-[#d97706]" : "bg-[#dc2626]/15 text-[#dc2626]",
                )}
              >
                {c.ok ? ICON.check : c.warn ? ICON.warn : ICON.cross}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium">{c.label}</p>
                <p className="truncate text-[12.5px] text-muted-foreground">{c.detail}</p>
                {!c.ok && <p className="mt-0.5 text-[12.5px] leading-[1.15rem] text-muted-foreground">{c.hint}</p>}
              </div>
              {!c.ok && (
                <Button
                  size="xs"
                  variant="secondary"
                  loading={busy === c.id}
                  disabled={!!busy && busy !== c.id}
                  onClick={async () => {
                    setBusy(c.id);
                    const s = await demoSuggest({ check: c.id, post, assets });
                    setBusy(null);
                    setProposal({ check: c.id, s });
                  }}
                >
                  Suggest fix
                </Button>
              )}
            </div>
            {proposal?.check === c.id && (
              <div className={cn("ml-6.5 rounded-lg border bg-muted/40 p-2.5", RISE)}>
                <p className="text-[12px] text-muted-foreground">Suggested</p>
                {proposal.s.field === "alt" ? (
                  <ul className="mt-0.5 flex flex-col gap-1 text-[13px]">
                    {Object.entries(proposal.s.alts).map(([id, alt]) => (
                      <li key={id}>{alt}</li>
                    ))}
                  </ul>
                ) : proposal.s.field === "body" ? (
                  <p className="mt-0.5 line-clamp-4 font-mono text-[12px] whitespace-pre-wrap">{proposal.s.value}</p>
                ) : (
                  <p className="mt-0.5 text-[13px]">{proposal.s.value}</p>
                )}
                <div className="mt-2 flex gap-1.5">
                  <Button size="xs" onClick={apply}>
                    Apply
                  </Button>
                  <Button size="xs" variant="ghost" onClick={() => setProposal(null)}>
                    Dismiss
                  </Button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------------------ */
/* Media                                                                                                        */
/* ------------------------------------------------------------------------------------------------------------ */

function MediaPage({ assets, missing, updateAsset }: { assets: MediaAsset[]; missing: number; updateAsset: (id: string, patch: Partial<MediaAsset>) => void }) {
  const [busy, setBusy] = useState<string[]>([]);
  const generate = async (list: MediaAsset[]) => {
    setBusy((b) => [...b, ...list.map((a) => a.id)]);
    await Promise.all(
      list.map(async (a) => {
        const alt = await onGenerateAlt(a);
        updateAsset(a.id, { alt, suggestedAlt: undefined });
        setBusy((b) => b.filter((x) => x !== a.id));
      }),
    );
  };
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col px-5 pt-6 pb-10 @container">
      <header className="flex items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1 className="text-[18px] leading-7 font-semibold tracking-[-0.01em]">Media</h1>
          <p className="text-[14px] leading-6 text-muted-foreground">
            {assets.length} files, {missing ? `${missing} without alt text` : "every picture described"}
          </p>
        </div>
        <Button icon={<Sparkle />} disabled={!missing} loading={busy.length > 0} onClick={() => generate(assets.filter((a) => !a.alt))}>
          Write missing alt text
        </Button>
      </header>
      <ul className="mt-6 grid grid-cols-2 gap-3 @2xl:grid-cols-3 @4xl:grid-cols-4">
        {assets.map((a) => (
          <li key={a.id} className="flex min-w-0 flex-col gap-2">
            <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
              <AssetArt asset={a} />
              {!a.alt && (
                <Badge variant="overlay" tone="warning" size="sm" className="absolute top-2 left-2">
                  No alt
                </Badge>
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium">{a.name}</p>
              <p className="text-[12px] text-muted-foreground">Image · {a.size}</p>
            </div>
            <textarea
              aria-label={`Alt text of ${a.name}`}
              rows={2}
              value={a.alt ?? ""}
              placeholder={a.suggestedAlt ? `Suggested: ${a.suggestedAlt}` : "Describe the picture"}
              onChange={(e) => updateAsset(a.id, { alt: e.target.value || undefined })}
              className={cn(FIELD, "resize-none text-[12.5px] leading-[1.1rem]")}
            />
            {!a.alt && (
              <Button size="xs" variant="secondary" icon={<Sparkle />} loading={busy.includes(a.id)} onClick={() => generate([a])} className="self-start">
                {a.suggestedAlt ? "Use suggestion" : "Generate alt text"}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------------------ */
/* History                                                                                                      */
/* ------------------------------------------------------------------------------------------------------------ */

function HistorySheet({ fixed, onClose, children }: { fixed: boolean; onClose: () => void; children: ReactNode }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className={cn(fixed ? "fixed" : "absolute", "inset-0 z-50")}>
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0 animate-[su-cms-fade_280ms_ease-out] bg-black/25 motion-reduce:animate-none" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cms-history"
        className="absolute inset-y-0 right-0 flex w-[min(400px,100%)] animate-[su-cms-slide_280ms_ease-out] flex-col border-l bg-background shadow-xl motion-reduce:animate-none"
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b px-4">
          <h2 id="cms-history" className="text-[15px] font-semibold">
            History
          </h2>
          <Button ref={closeRef} size="sm" variant="ghost" icon={ICON.close} aria-label="Close history" onClick={onClose} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}

function RevisionHistory({ draft, revisions, now, onRestore }: { draft: Post; revisions: Revision[]; now: number; onRestore: (r: Revision) => void }) {
  const [pick, setPick] = useState(revisions[0]?.id);
  const [restoring, setRestoring] = useState(false);
  const rev = revisions.find((r) => r.id === pick) ?? revisions[0];
  if (!rev) return <p className="text-[13px] text-muted-foreground">No saved versions yet. Autosave keeps one while you write.</p>;
  const parts = wordDiff(rev.body, draft.body);
  const same = rev.body === draft.body && rev.title === draft.title;
  const day = (at: number) => (now - at < 24 * 60 * 60_000 && new Date(at).getUTCDate() === new Date(now).getUTCDate() ? "Today" : "Earlier");
  return (
    <div className="flex flex-col gap-4">
      <ul aria-label="Saved versions" className="flex flex-col gap-0.5">
        {revisions.map((r, i) => (
          <li key={r.id}>
            {(i === 0 || day(revisions[i - 1].at) !== day(r.at)) && <p className="px-2 pt-2 pb-1 text-[12px] text-muted-foreground">{day(r.at)}</p>}
            <button
              type="button"
              aria-pressed={r.id === rev.id}
              onClick={() => setPick(r.id)}
              className={cn("flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/50", r.id === rev.id && "bg-muted")}
            >
              <span className="pt-px font-mono text-[12px] text-muted-foreground">{day(r.at) === "Today" ? clock(r.at) : shortDate(r.at).split(",")[0]}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium">{r.label}</span>
                <span className="block text-[12.5px] text-muted-foreground">{r.by}</span>
              </span>
              {r.body === draft.body && r.title === draft.title && (
                <Badge tone="accent" size="sm">
                  Current
                </Badge>
              )}
            </button>
          </li>
        ))}
      </ul>
      <div className="rounded-xl border p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[14px] font-semibold">{rev.label}</p>
            <p className="text-[12.5px] text-muted-foreground">
              Saved by {rev.by}, {ago(rev.at, now)}
            </p>
          </div>
          <Button
            size="sm"
            disabled={same}
            loading={restoring}
            onClick={async () => {
              setRestoring(true);
              await savePost({ ...draft, title: rev.title, body: rev.body });
              setRestoring(false);
              onRestore(rev);
            }}
          >
            Restore
          </Button>
        </div>
        <p className="mt-2 text-[12.5px] text-muted-foreground">{same ? "Same as the draft" : `Draft compared with this version: ${diffSummary(parts)}`}</p>
        {rev.title !== draft.title && (
          <p className="mt-2 text-[13px]">
            Title: <del className="text-[#dc2626] dark:text-[#f87171]">{rev.title}</del> <ins className="text-[#15803d] no-underline dark:text-[#4ade80]">{draft.title}</ins>
          </p>
        )}
        {!same && (
          <p className="mt-2 max-h-64 overflow-y-auto text-[13px] leading-6 whitespace-pre-wrap">
            {parts.map((p, i) =>
              p.op === "same" ? (
                <span key={i} className="text-muted-foreground">
                  {p.text}
                </span>
              ) : p.op === "del" ? (
                <del key={i} className="text-[#dc2626] dark:text-[#f87171]">
                  {p.text}
                </del>
              ) : (
                <ins key={i} className="bg-[#16a34a]/12 text-[#15803d] no-underline dark:text-[#4ade80]">
                  {p.text}
                </ins>
              ),
            )}
          </p>
        )}
      </div>
    </div>
  );
}
