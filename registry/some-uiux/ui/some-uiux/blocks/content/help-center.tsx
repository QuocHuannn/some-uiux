"use client";
/** @registry name="help-center" type="block" title="Help center" description="A help center: a search hero, category cards with article counts, popular articles, and article pages with breadcrumbs, “Was this helpful?” feedback and related articles, plus a contact card." */

import { useId, useMemo, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { blocksText, ProseBlocks, type ProseBlock } from "@/components/ui/some-uiux/blocks/content/prose";
import { formatDate, highlightMatches, readingMinutes, searchItems } from "@/components/ui/some-uiux/blocks/content/content-utils";

export interface HelpCategory {
  id: string;
  title: string;
  description?: ReactNode;
  /** 20px glyph in the category card. */
  icon?: ReactNode;
}

export interface HelpArticle {
  id: string;
  /** The id of its category. */
  category: string;
  title: string;
  summary?: string;
  blocks: ProseBlock[];
  /** Listed under "Popular articles" on the home view. */
  popular?: boolean;
  updated?: string | number | Date;
}

export type HelpView = { type: "home" } | { type: "category"; id: string } | { type: "article"; id: string };

export interface HelpContact {
  title: string;
  text?: ReactNode;
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface HelpCenterProps {
  categories: HelpCategory[];
  articles: HelpArticle[];
  title?: ReactNode;
  description?: ReactNode;
  placeholder?: string;
  /** Controlled view, for routing. Leave unset to let the component keep it. */
  view?: HelpView;
  onViewChange?: (view: HelpView) => void;
  /** Called when the reader rates an article; `comment` is what was missing (No, optional). */
  onFeedback?: (articleId: string, helpful: boolean, comment?: string) => void;
  /** The card at the end of every view. */
  contact?: HelpContact;
  locale?: string;
  className?: string;
}

const HOME: HelpView = { type: "home" };
const card = "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_8%,transparent)]";
const list = cn("flex flex-col divide-y divide-[color-mix(in_srgb,var(--foreground)_7%,transparent)] rounded-[12px] bg-card", card);

const ChevronRight = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M6 4l4 4-4 4" />
  </svg>
);
const SearchGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <circle cx="7" cy="7" r="4.75" />
    <path d="m10.5 10.5 3 3" />
  </svg>
);

function ArticleRow({ a, query, onOpen }: { a: HelpArticle; query?: string; onOpen: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={cn("flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) first:rounded-t-[12px] last:rounded-b-[12px] hover:bg-[color-mix(in_srgb,var(--foreground)_3.5%,transparent)]", focusRing)}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-semibold text-foreground">
            {(query ? highlightMatches(a.title, query) : [{ text: a.title, match: false }]).map((s, i) =>
              s.match ? (
                <mark key={i} className="rounded-[3px] bg-amber-300/45 text-inherit dark:bg-amber-400/30">
                  {s.text}
                </mark>
              ) : (
                <span key={i}>{s.text}</span>
              ),
            )}
          </span>
          {a.summary && <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">{a.summary}</span>}
        </span>
        <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
      </button>
    </li>
  );
}

function Crumb({ label, onClick, current }: { label: string; onClick?: () => void; current?: boolean }) {
  const cls = "inline-flex min-w-0 max-w-[16rem] items-center gap-1.5 rounded-[6px] px-1 py-0.5";
  return current ? (
    <span aria-current="page" className={cn(cls, "font-medium text-foreground")}>
      <span className="truncate">{label}</span>
    </span>
  ) : (
    <button type="button" onClick={onClick} className={cn(cls, focusRing, "cursor-pointer text-muted-foreground transition-colors ease-(--su-ease-out) duration-(--su-dur-fast) hover:text-foreground")}>
      <span className="truncate">{label}</span>
    </button>
  );
}

function Feedback({ id, onFeedback }: { id: string; onFeedback?: HelpCenterProps["onFeedback"] }) {
  const [step, setStep] = useState<"ask" | "missing" | "done">("ask");
  const [comment, setComment] = useState("");
  const uid = useId();
  const box = "mt-10 rounded-[12px] bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] px-4 py-4";
  if (step === "done")
    return (
      <div role="status" className={cn(box, "text-[14px] font-semibold text-foreground")}>
        Thanks for telling us.
      </div>
    );
  if (step === "missing")
    return (
      <div role="group" aria-labelledby={uid} className={box}>
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            onFeedback?.(id, false, comment.trim() || undefined);
            setStep("done");
          }}
        >
          <label id={uid} htmlFor={`${uid}-c`} className="text-[14px] font-semibold text-foreground">
            What was missing?
          </label>
          <Textarea id={`${uid}-c`} rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Optional: what did you expect to find?" />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onFeedback?.(id, false);
                setStep("done");
              }}
            >
              Skip
            </Button>
            <Button type="submit" size="sm">
              Send
            </Button>
          </div>
        </form>
      </div>
    );
  return (
    <div role="group" aria-labelledby={uid} className={box}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span id={uid} className="text-[14px] font-semibold text-foreground">
          Was this helpful?
        </span>
        <span className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              onFeedback?.(id, true);
              setStep("done");
            }}
          >
            Yes
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setStep("missing")}>
            No
          </Button>
        </span>
      </div>
    </div>
  );
}

/** A help center: search hero, category cards, popular articles, category and article views with feedback and related articles. */
export function HelpCenter({
  categories,
  articles,
  title = "How can we help?",
  description,
  placeholder = "Search the help center",
  view: viewProp,
  onViewChange,
  onFeedback,
  contact,
  locale,
  className,
}: HelpCenterProps) {
  const [inner, setInner] = useState<HelpView>(HOME);
  const view = viewProp ?? inner;
  const [query, setQuery] = useState("");
  const go = (v: HelpView) => {
    setQuery("");
    if (viewProp === undefined) setInner(v);
    onViewChange?.(v);
  };
  const searchable = useMemo(() => articles.map((a) => ({ ...a, text: `${a.summary ?? ""} ${blocksText(a.blocks)}` })), [articles]);
  const results = useMemo(() => (query.trim() ? searchItems(searchable, query) : null), [searchable, query]);
  const catOf = (id: string) => categories.find((c) => c.id === id);
  const article = view.type === "article" ? articles.find((a) => a.id === view.id) : undefined;
  const category = view.type === "category" ? catOf(view.id) : article ? catOf(article.category) : undefined;
  const searching = results !== null;
  const open = (a: HelpArticle) => go({ type: "article", id: a.id });

  const related = article
    ? [...articles.filter((a) => a.id !== article.id && a.category === article.category), ...articles.filter((a) => a.id !== article.id && a.category !== article.category && a.popular), ...articles.filter((a) => a.id !== article.id && a.category !== article.category && !a.popular)].slice(0, 3)
    : [];

  const search = (
    <form role="search" className="w-full max-w-xl" onSubmit={(e) => e.preventDefault()}>
      <Input size="lg" type="search" icon={<SearchGlyph />} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </form>
  );

  return (
    <div className={cn("@container w-full scroll-mt-20", className)}>
      {view.type === "home" || searching ? (
        <header className={cn("flex flex-col items-center gap-3 rounded-2xl bg-card px-5 py-12 text-center", card)}>
          <h2 className="font-heading text-[32px] leading-tight font-semibold text-foreground @[640px]:text-[48px] @[640px]:tracking-tight">{title}</h2>
          {description && <p className="max-w-xl text-[15px] text-muted-foreground">{description}</p>}
          <div className="mt-3 flex w-full justify-center">{search}</div>
        </header>
      ) : (
        <div className="flex flex-col gap-4">
          <nav aria-label="Breadcrumb">
            <ol className="flex min-w-0 flex-wrap items-center gap-y-1 text-[13.5px]">
              <li className="flex min-w-0 items-center gap-1">
                <Crumb label="Help center" onClick={() => go(HOME)} />
              </li>
              {category && (
                <li className="flex min-w-0 items-center gap-1">
                  <span aria-hidden="true" className="flex flex-none items-center text-muted-foreground/60">
                    <ChevronRight className="size-3.5" />
                  </span>
                  <Crumb label={category.title} current={!article} onClick={() => go({ type: "category", id: category.id })} />
                </li>
              )}
              {article && (
                <li className="flex min-w-0 items-center gap-1">
                  <span aria-hidden="true" className="flex flex-none items-center text-muted-foreground/60">
                    <ChevronRight className="size-3.5" />
                  </span>
                  <Crumb label={article.title} current />
                </li>
              )}
            </ol>
          </nav>
          {view.type === "category" && <div className="flex w-full justify-center">{search}</div>}
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {results ? `${results.length} ${results.length === 1 ? "article" : "articles"} found` : ""}
      </p>

      {searching ? (
        <section aria-label="Search results" className="mx-auto mt-8 max-w-3xl">
          {results.length > 0 ? (
            <ul className={list}>
              {results.map((a) => (
                <ArticleRow key={a.id} a={a} query={query} onOpen={() => open(a)} />
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-[14px] text-muted-foreground">No articles match “{query.trim()}”. Try other words, or contact us below.</p>
          )}
        </section>
      ) : view.type === "home" || (view.type === "category" && !category) || (view.type === "article" && !article) ? (
        <>
          <section aria-labelledby="su-help-cats" className="mt-10">
            <h3 id="su-help-cats" className="sr-only">
              Categories
            </h3>
            <ul className="grid gap-3 @[560px]:grid-cols-2 @[960px]:grid-cols-4">
              {categories.map((c) => {
                const n = articles.filter((a) => a.category === c.id).length;
                return (
                  <li key={c.id} className="flex">
                    <button
                      type="button"
                      onClick={() => go({ type: "category", id: c.id })}
                      className={cn("flex w-full flex-col gap-2 rounded-[12px] bg-card p-4 text-left transition-[box-shadow,transform] ease-(--su-ease-out) duration-(--su-dur) hover:-translate-y-px hover:shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent),0_6px_18px_-8px_rgb(0_0_0/0.18)]", card, focusRing)}
                    >
                      {c.icon && <span className="grid size-10 place-items-center rounded-[12px] bg-[color-mix(in_srgb,var(--primary)_9%,transparent)] text-primary [&_svg]:size-5">{c.icon}</span>}
                      <span className="text-[15px] font-semibold text-foreground">{c.title}</span>
                      {c.description && <span className="text-[13px] leading-relaxed text-muted-foreground">{c.description}</span>}
                      <span className="mt-auto pt-1 text-[13px] text-muted-foreground tabular-nums">{`${n} ${n === 1 ? "article" : "articles"}`}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
          {articles.some((a) => a.popular) && (
            <section aria-labelledby="su-help-pop" className="mt-10">
              <h3 id="su-help-pop" className="font-heading mb-3 text-[16px] font-semibold text-foreground">
                Popular articles
              </h3>
              <ul className={list}>
                {articles
                  .filter((a) => a.popular)
                  .map((a) => (
                    <ArticleRow key={a.id} a={a} onOpen={() => open(a)} />
                  ))}
              </ul>
            </section>
          )}
        </>
      ) : view.type === "category" && category ? (
        <section aria-labelledby="su-help-cat" className="mt-8">
          <h2 id="su-help-cat" className="font-heading text-[24px] leading-tight font-semibold text-foreground">
            {category.title}
          </h2>
          {category.description && <p className="mt-1 text-[14px] text-muted-foreground">{category.description}</p>}
          <div className="mt-6">
            <ul className={list}>
              {articles
                .filter((a) => a.category === category.id)
                .map((a) => (
                  <ArticleRow key={a.id} a={a} onOpen={() => open(a)} />
                ))}
            </ul>
          </div>
        </section>
      ) : article ? (
        <div className="mt-8 grid gap-10 @[900px]:grid-cols-[minmax(0,1fr)_240px]">
          <article aria-labelledby="su-help-title" className="min-w-0">
            <h1 id="su-help-title" className="font-heading text-[32px] leading-tight font-semibold text-foreground">
              {article.title}
            </h1>
            <p className="mt-2 text-[13px] text-muted-foreground">
              {`${Math.max(1, readingMinutes(blocksText(article.blocks)))} min read`}
              {article.updated ? ` · Updated ${formatDate(article.updated, locale)}` : ""}
            </p>
            <ProseBlocks blocks={article.blocks} className="mt-6 text-[15px] leading-[1.75]" />
            <Feedback key={article.id} id={article.id} onFeedback={onFeedback} />
          </article>
          {related.length > 0 && (
            <aside aria-labelledby="su-help-rel" className="@[900px]:pt-2">
              <h2 id="su-help-rel" className="mb-3 text-[13px] text-muted-foreground">
                Related articles
              </h2>
              <ul className="flex flex-col gap-1">
                {related.map((a) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => open(a)}
                      className={cn("w-full rounded-[8px] px-2 py-1.5 text-left text-[14px] text-foreground/85 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] hover:text-foreground", focusRing)}
                    >
                      {a.title}
                    </button>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
      ) : null}

      {contact && (
        <aside className={cn("mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-card px-5 py-5", card)}>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-foreground">{contact.title}</p>
            {contact.text && <p className="mt-1 text-[14px] text-muted-foreground">{contact.text}</p>}
          </div>
          {contact.href && !contact.onClick ? (
            <a href={contact.href} className={buttonClass("primary", "md")}>
              {contact.label}
            </a>
          ) : (
            <Button onClick={contact.onClick}>{contact.label}</Button>
          )}
        </aside>
      )}
    </div>
  );
}

export default HelpCenter;
