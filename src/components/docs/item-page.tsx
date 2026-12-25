import type { ReactNode } from "react";
import { DocsHelpCard, DocsLayout, DocsPager } from "@/components/ui/some-uiux/blocks/docs/docs-layout";
import { DocsPageHeader, type DocsPageLink } from "@/components/ui/some-uiux/blocks/docs/docs-page-header";
import { DocsToc } from "@/components/ui/some-uiux/blocks/docs/docs-toc";
import { slugify, type TocItem } from "@/components/ui/some-uiux/blocks/docs/docs-utils";
import { CountVisit } from "@/components/site/visits";
import { TemplateCard } from "@/components/templates/template-card";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { PicFallback, Thumb } from "@/components/landing/wall/thumb";
import { Example } from "@/content/examples.generated";
import { EXAMPLES, PAGES, type ExampleEntry, type PageEntry } from "@/content/index.generated";
import { loadMeta } from "@/content/loaders.generated";
import type { ExampleMeta } from "@/content/types";
import { categoryOf, isDoc, neighbours, type Neighbour } from "@/lib/docs";
import { exampleSource } from "@/lib/page-markdown";
import { ISSUES_URL, REPO_URL, SITE_URL } from "@/lib/site";
import { kitPath } from "@/lib/kit-paths";
import { kitsWith } from "@/lib/kits";
import { kindHref, kindOf, templateGroups, TEMPLATES_HREF, type TemplateItem } from "@/lib/templates";
import { cn } from "@/lib/utils";
import registry from "../../../registry.json";
import { CopyPage } from "./copy-page";
import { NextLink } from "./next-link";
import { ExampleCard, PreviewPending } from "./example-card";
import type { HeroStageKind } from "./hero-stage";
import { InstallBlock, InstallChip } from "./install-block";
import { Inline } from "./inline";
import { FoldedText, PhoneLead } from "./phone-lead";
import { PropsTable } from "./props-table";
import { TemplateShowcase } from "./template-showcase";
import { SaveButton } from "./gallery-saved";

const H2 = ({ id, children }: { id: string; children: ReactNode }) => (
  <h2 id={id} className="scroll-mt-24 text-[22px] font-semibold tracking-[-0.01em]">
    {children}
  </h2>
);

const sourceOf = (name: string | undefined) => {
  const file = (registry.items as { name: string; files?: { path: string }[] }[]).find((i) => i.name === name)?.files?.[0]?.path;
  return file ? `${REPO_URL}/blob/main/${file}` : REPO_URL;
};

const pagerLink = (p: Neighbour | null): DocsPageLink | null => p && { href: `/docs/${p.slug}`, title: p.title, section: p.crossing };

/** An example slot this build shows: its metadata, its ported file when there is one, and the title its card shows. */
interface Slot {
  n: number;
  meta: ExampleMeta;
  entry?: ExampleEntry;
  title: string;
}

/**
 * The in-context view a page's previews offer, by category: a background behind a sample hero, an illustration beside
 * one, a marketing hero at the top of a sample page. New items in those categories get it without a change here.
 */
function stageFor(page: PageEntry): HeroStageKind | undefined {
  if (page.category === "Backgrounds") return "behind";
  if (page.category === "Illustrations") return "beside";
  if (page.category === "Marketing" && /(^|-)hero(-|$)/.test(page.slug)) return "page";
  return undefined;
}

/**
 * The examples of a page that this build shows, each with its component when ported or a placeholder when not. The
 * first card peeks at its code, and `afterFirst` (the phone's install row) sits right under it.
 */
function Examples({ slug, slots, stage, afterFirst }: { slug: string; slots: Slot[]; stage?: HeroStageKind; afterFirst?: ReactNode }) {
  // A single card needs no heading: the page's H1 already names it.
  const many = slots.length > 1;
  const cards = slots.map(({ n, entry, title }, i) => {
    if (!entry) return <PreviewPending key={n} title={many ? title : undefined} titleId={many ? `example-${n}` : undefined} />;
    return (
      <ExampleCard key={n} slug={slug} n={n} title={many ? title : undefined} code={exampleSource(slug, entry.file)} flush={entry.flush} stage={stage} peek={i === 0}>
        <Example id={`${slug}/${entry.file}`} />
      </ExampleCard>
    );
  });
  const [first, ...rest] = cards;
  return (
    <div className="flex flex-col gap-10">
      {afterFirst ? (
        <div className="flex flex-col gap-4">
          {first}
          {afterFirst}
        </div>
      ) : (
        first
      )}
      {rest}
    </div>
  );
}

/** "Used for" as a one-line disclosure: the phone's version of the list under the title. */
function UsedForDisclosure({ items }: { items: string[] }) {
  return (
    <details className="group rounded-lg border bg-card/60">
      <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-lg px-3 text-[13px] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <span className="shrink-0 font-medium">Used for</span>
        <span className="min-w-0 truncate text-muted-foreground">{items.join(" · ")}</span>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" className="ml-auto size-3.5 shrink-0 text-muted-foreground transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) group-open:rotate-180">
          <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
        </svg>
      </summary>
      <ul className="flex flex-col gap-1.5 px-3 pt-1 pb-3 text-[13px] text-muted-foreground">
        {items.map((u) => (
          <li key={u} className="flex items-center gap-2">
            <span aria-hidden="true" className="size-1 shrink-0 rounded-full bg-muted-foreground/45" />
            {u}
          </li>
        ))}
      </ul>
    </details>
  );
}

const CHECK = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const CROSS = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className="size-3">
    <path d="m4.75 4.75 6.5 6.5m0-6.5-6.5 6.5" />
  </svg>
);

/** One "When to use" card: a heading with its icon, and the points. */
function UseCard({ title, icon, tone, points }: { title: string; icon: ReactNode; tone: string; points: string[] }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <h3 data-toc="false" className="mb-3 flex items-center gap-2 text-[13.5px] font-semibold">
        <span className={`grid size-5 place-items-center rounded-full ${tone}`}>{icon}</span>
        {title}
      </h3>
      <ul className="flex flex-col gap-2 text-[14px] leading-relaxed text-muted-foreground">
        {points.map((w, i) => (
          <li key={i} className="flex gap-2.5">
            <span aria-hidden="true" className="mt-[0.6em] size-1 shrink-0 rounded-full bg-muted-foreground/50" />
            <span>
              <Inline text={w} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Templates to look at next: the rest of this one's kind, filled up from its side (websites or apps) to three. */
function relatedTemplates(slug: string): TemplateItem[] {
  const kind = kindOf(slug);
  if (!kind) return [];
  const others = kind.items.filter((i) => i.slug !== slug);
  // After this one in its kind, so walking from page to page goes through all of them.
  const at = kind.items.findIndex((i) => i.slug === slug);
  const same = [...others.slice(at), ...others.slice(0, at)].slice(0, 3);
  const near = templateGroups().filter((g) => g.side === kind.side && g.id !== kind.id).map((g) => g.items[0]);
  return [...same, ...near].slice(0, 3);
}

export async function ItemPage({ slug }: { slug: string }) {
  const page = PAGES[slug];
  const meta = (await loadMeta[slug]()).default;
  const { prev, next } = neighbours(slug);
  const category = categoryOf(slug);
  const usage = meta.notes.filter((n) => n.title === "Usage");
  const afterProps = meta.notes.filter((n) => n.title !== "Usage");
  const hasInstall = !isDoc(page) && meta.registry.length > 0;
  const isTemplate = meta.section === "Templates";
  // Templates are found by the kind of site they are for (/templates), not by their sidebar category.
  const kind = isTemplate ? kindOf(slug) : undefined;
  const related = isTemplate ? relatedTemplates(slug) : [];

  const ported = EXAMPLES[slug] ?? [];
  const slots: Slot[] = meta.examples
    .map((e, n) => {
      const entry = ported.find((x) => x.n === n);
      return { n, meta: e, entry, title: entry?.title ?? e.title };
    });
  const many = slots.length > 1;
  // A template shows its first example as the page's showcase; the rest (if any) follow as usual.
  const showcase = isTemplate ? slots.find((s) => s.entry) : undefined;
  const listed = showcase ? slots.filter((s) => s !== showcase) : slots;
  // The rest of this page's category, one filter away in the gallery; a template's kind has a page.
  const moreHref = kind ? kindHref(kind.id) : category && `/docs/gallery?cat=${encodeURIComponent(category.id)}`;
  const moreLike = moreHref ? (
    <NextLink
      href={moreHref}
      className="inline-flex min-h-10 w-fit items-center gap-1.5 rounded-md text-[13px] font-medium text-muted-foreground underline-offset-4 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:text-foreground hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-coarse:min-h-11"
    >
      More like this in {kind?.label ?? category?.label}
      <span aria-hidden="true">→</span>
    </NextLink>
  ) : null;
  const builtFrom = meta.worksWith.map((w) => ({ ...w, ok: Boolean(PAGES[w.slug]) }));

  const toc: TocItem[] = [
    ...(many && !isTemplate ? [{ id: "examples", text: "Examples", depth: 2 as const }, ...slots.map((s) => ({ id: `example-${s.n}`, text: s.title, depth: 3 as const }))] : []),
    ...(hasInstall ? [{ id: "installation", text: "Installation", depth: 2 as const }] : []),
    ...(meta.handles.length ? [{ id: "what-it-handles", text: "What it handles", depth: 2 as const }] : []),
    ...(meta.states.length ? [{ id: "states", text: "States", depth: 2 as const }] : []),
    ...(meta.worksWith.length && !isTemplate ? [{ id: "works-with", text: "Works with", depth: 2 as const }] : []),
    ...usage.map((n) => ({ id: slugify(n.title), text: n.title, depth: 2 as const })),
    ...(meta.props.length ? [{ id: "props", text: "Props", depth: 2 as const }] : []),
    ...afterProps.map((n) => ({ id: slugify(n.title), text: n.title, depth: 2 as const })),
    ...(meta.whenToUse.length || meta.whenNotToUse.length ? [{ id: "when-to-use", text: "When to use", depth: 2 as const }] : []),
  ];
  const note = (n: { title: string; paragraphs: string[] }) => (
    <section key={n.title} className="flex flex-col gap-3">
      <H2 id={slugify(n.title)}>{n.title}</H2>
      {n.paragraphs.map((p, i) => (
        <p key={i} className="text-[15px] leading-7 text-muted-foreground">
          <Inline text={p} />
        </p>
      ))}
    </section>
  );
  const issueUrl = `${REPO_URL}/issues/new?title=${encodeURIComponent(`[${meta.title}] `)}`;
  const stage = isTemplate ? undefined : stageFor(page);

  // On a phone the preview comes right after the title and lead: the install command, Copy page and "Used for" move
  // under the first preview (a page with no preview keeps them under the title).
  const hasPreview = Boolean(showcase?.entry) || listed.length > 0;
  const copyPage = <CopyPage slug={slug} sourceUrl={sourceOf(meta.registry[0])} />;
  const save = !isDoc(page) && <SaveButton slug={slug} title={meta.title} labelled />;
  const phoneMeta = hasPreview ? (
    <div className="flex flex-col gap-3 sm:hidden">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {hasInstall && <InstallChip name={meta.registry[0]} siteUrl={SITE_URL} className="min-w-0" />}
        {copyPage}
        {save}
      </div>
      {meta.usedFor.length > 0 && <UsedForDisclosure items={meta.usedFor} />}
    </div>
  ) : null;

  const usedFor = meta.usedFor.length > 0 && (
    <div className={cn("flex flex-wrap items-baseline gap-x-3 gap-y-1.5", hasPreview && "max-sm:hidden")}>
      <span className="text-[12.5px] font-medium">Used for</span>
      <ul aria-label="Used for" className="contents">
        {meta.usedFor.map((u) => (
          <li key={u} className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <span aria-hidden="true" className="size-1 rounded-full bg-muted-foreground/45" />
            {u}
          </li>
        ))}
      </ul>
    </div>
  );

  const kits = kitsWith(slug);
  const usedInKits = kits.length > 0 && (
    <p className="text-[13px] text-muted-foreground">
      <span className="font-medium text-foreground">Used in kits:</span>{" "}
      {kits.map((k, i) => (
        <span key={k.id}>
          {i > 0 && ", "}
          <NextLink href={kitPath(k.id)} className="rounded-sm text-foreground underline underline-offset-4 hover:no-underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            {k.name}
          </NextLink>
        </span>
      ))}
    </p>
  );

  return (
    <DocsLayout
      width="wide"
      // A template's preview takes the whole content width: no rail beside it (its sections are few, and the page's
      // Copy menu keeps the source link).
      toc={
        isTemplate ? undefined : (
          <DocsToc
            items={toc}
            offset={80}
            links={{
              title: "Contribute",
              items: [
                { label: "Report an issue", href: issueUrl },
                { label: "View source", href: sourceOf(meta.registry[0]) },
              ],
            }}
          />
        )
      }
      footer={
        <>
          <DocsPager prev={pagerLink(prev)} next={pagerLink(next)} linkAs={NextLink} />
          <DocsHelpCard
            actions={[
              { label: "Report an issue", href: issueUrl },
              { label: "Browse issues", href: ISSUES_URL },
            ]}
          >
            Stuck on {meta.title}, or found something off? Open an issue on GitHub.
          </DocsHelpCard>
        </>
      }
    >
      {hasInstall && <CountVisit type="item_view" id={slug} />}
      <article className="flex min-w-0 flex-col gap-8 sm:gap-10">
        <div className="flex flex-col gap-4">
          <DocsPageHeader
            title={meta.title}
            // About three phone lines (15px on a 350px column) and more: clamped there, with Read more.
            // A template's lead is cut at every width: its first screen is the live template.
            lead={
              showcase?.entry && meta.description.length > 170 ? <FoldedText text={meta.description} lines={2} /> : <PhoneLead text={meta.description} clamp={hasPreview && meta.description.length > 150} />
            }
            breadcrumb={[
              ...(kind ? [{ label: "Templates", href: TEMPLATES_HREF }, { label: kind.label, href: kindHref(kind.id) }] : category ? [{ label: category.label, href: category.href }] : []),
              { label: meta.title },
            ]}
            prev={pagerLink(prev)}
            next={pagerLink(next)}
            linkAs={NextLink}
          />
          {/* From sm the two share a row: the chip shrinks (its URL elides) rather than pushing Copy page down. */}
          <div className={cn("flex min-w-0 flex-wrap items-center gap-2 sm:flex-nowrap", hasPreview && "max-sm:hidden")}>
            {hasInstall && <InstallChip name={meta.registry[0]} siteUrl={SITE_URL} className="min-w-0 sm:max-w-[min(100%,36rem)]" />}
            {copyPage}
            {save}
          </div>
          {!showcase?.entry && usedFor}
          {usedInKits}
        </div>

        {showcase?.entry && (
          <div className="flex flex-col gap-4">
            <TemplateShowcase slug={slug} title={meta.title} code={exampleSource(slug, showcase.entry.file)} flush={showcase.entry.flush}>
              <Example id={`${slug}/${showcase.entry.file}`} />
            </TemplateShowcase>
            {phoneMeta}
            {usedFor}
            {builtFrom.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-[12.5px] font-medium">Built from</span>
                {builtFrom.map((w) =>
                  w.ok ? (
                    <Tooltip key={w.slug} content={w.note}>
                      <NextLink
                        href={`/docs/${w.slug}`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border bg-card px-3 text-[13px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring pointer-coarse:h-10"
                      >
                        {w.title}
                        <span aria-hidden="true" className="text-muted-foreground">
                          →
                        </span>
                      </NextLink>
                    </Tooltip>
                  ) : (
                    <span key={w.slug} className="inline-flex h-8 items-center rounded-full border border-dashed px-3 text-[13px] text-muted-foreground">
                      {w.title}
                    </span>
                  ),
                )}
                {moreLike && <span className="ml-auto">{moreLike}</span>}
              </div>
            )}
            {builtFrom.length === 0 && moreLike}
          </div>
        )}

        {listed.length > 0 && (
          <section id="examples" className="flex scroll-mt-24 flex-col gap-5">
            <h2 data-toc="false" className="sr-only">
              Examples
            </h2>
            {many && !isTemplate && (
              // On a phone the chips stay on one line and scroll sideways (to the screen's edges), so the first preview
              // is not pushed down by rows of them.
              <nav
                aria-label="Examples on this page"
                className="flex gap-2 max-sm:-mx-5 max-sm:overflow-x-auto max-sm:px-5 max-sm:py-1 max-sm:[scrollbar-width:none] sm:flex-wrap"
              >
                {slots.map((s, i) => (
                  <a
                    key={s.n}
                    href={`#example-${s.n}`}
                    className="group inline-flex h-8 shrink-0 items-center gap-2 rounded-full border bg-card pr-3 pl-1.5 text-[13px] whitespace-nowrap transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring pointer-coarse:h-10"
                  >
                    <span aria-hidden="true" className="grid h-5 min-w-5 place-items-center rounded-full bg-muted px-1 font-mono text-[10.5px] text-muted-foreground tabular-nums group-hover:bg-background">
                      {i + 1}
                    </span>
                    {s.title}
                  </a>
                ))}
              </nav>
            )}
            <Examples slug={slug} slots={listed} stage={stage} afterFirst={showcase ? undefined : phoneMeta} />
          </section>
        )}

        {hasInstall && (
          <section className="flex flex-col gap-3">
            <H2 id="installation">Installation</H2>
            <InstallBlock name={meta.registry[0]} siteUrl={SITE_URL} />
          </section>
        )}

        {meta.handles.length > 0 && (
          <section className="flex flex-col gap-3">
            <H2 id="what-it-handles">What it handles</H2>
            <ol className="flex flex-col gap-2.5">
              {meta.handles.map((h, i) => (
                <li key={i} className="flex gap-3 text-[14.5px] leading-7">
                  <span aria-hidden="true" className="mt-1.5 grid size-5 shrink-0 place-items-center rounded-md bg-muted font-mono text-[10.5px] text-muted-foreground">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>
                    <Inline text={h} />
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {meta.states.length > 0 && (
          <section className="flex flex-col gap-3">
            <H2 id="states">States</H2>
            {/* Rows, not a table: the timing sits beside the state from sm and under it on a phone, so nothing scrolls sideways. */}
            <ul aria-label="States" className="divide-y rounded-xl border bg-card">
              {meta.states.map((s) => (
                <li key={s.state} className="grid gap-x-6 gap-y-1 px-4 py-3 text-[13.5px] leading-relaxed sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)_minmax(0,11rem)]">
                  <span className="font-medium">{s.state}</span>
                  <span className="text-muted-foreground">{s.moves}</span>
                  <span className="font-mono text-[12px] text-muted-foreground sm:text-right">{s.timing}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {!isTemplate && builtFrom.length === 0 && moreLike}

        {!isTemplate && builtFrom.length > 0 && (
          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <H2 id="works-with">Works with</H2>
              {moreLike}
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {builtFrom.map((w) => {
                const body = (
                  <>
                    {/* Pictures exist only for pages with examples: a prose page or a part of another page goes straight to the fallback. */}
                    {EXAMPLES[w.slug]?.length ? (
                      <Thumb slug={w.slug} n={0} small fallback={<PicFallback category={PAGES[w.slug]?.category ?? w.slug} />} className="aspect-[16/10] border-b" />
                    ) : (
                      <div aria-hidden="true" className="relative aspect-[16/10] overflow-hidden border-b bg-background">
                        <div className="absolute inset-0">
                          <PicFallback category={PAGES[w.slug]?.category ?? w.slug} />
                        </div>
                      </div>
                    )}
                    <span className="flex flex-col gap-0.5 px-4 py-3">
                      <span className="text-[14px] font-medium">{w.title}</span>
                      <span className="text-[13px] leading-snug text-muted-foreground">{w.note}</span>
                    </span>
                  </>
                );
                return (
                  <li key={w.slug}>
                    {w.ok ? (
                      <NextLink
                        href={`/docs/${w.slug}`}
                        className="group flex h-full flex-col overflow-hidden rounded-xl border bg-card transition-[border-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) hover:border-foreground/20 hover:shadow-[0_10px_28px_-18px_rgb(0_0_0/0.35)] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:[&_img]:transition-transform motion-safe:[&_img]:duration-(--su-dur-slow) motion-safe:[&_img]:ease-(--su-ease-out) motion-safe:hover:[&_img]:scale-[1.03]"
                      >
                        {body}
                      </NextLink>
                    ) : (
                      <div className="flex h-full flex-col overflow-hidden rounded-xl border bg-card">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {usage.map(note)}

        {meta.props.length > 0 && (
          <section className="flex flex-col gap-4">
            <H2 id="props">Props</H2>
            {meta.props.map((t, i) => (
              <PropsTable key={i} table={t} />
            ))}
          </section>
        )}

        {afterProps.map(note)}

        {(meta.whenToUse.length > 0 || meta.whenNotToUse.length > 0) && (
          <section className="flex flex-col gap-4">
            <H2 id="when-to-use">When to use</H2>
            <div className="grid gap-4 sm:grid-cols-2">
              {meta.whenToUse.length > 0 && <UseCard title="Use it for" icon={CHECK} tone="bg-emerald-500/12 text-emerald-700 dark:text-emerald-400" points={meta.whenToUse} />}
              {meta.whenNotToUse.length > 0 && <UseCard title="Reach for something else" icon={CROSS} tone="bg-rose-500/12 text-rose-700 dark:text-rose-400" points={meta.whenNotToUse} />}
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section aria-labelledby="more-templates" className="flex flex-col gap-4 border-t pt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="more-templates" data-toc="false" className="text-[22px] font-semibold tracking-[-0.01em]">
                More templates
              </h2>
              <NextLink href={TEMPLATES_HREF} className="inline-flex min-h-8 items-center gap-1.5 rounded-md text-[13.5px] font-medium underline-offset-4 hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-coarse:min-h-11">
                Every kind of site
                <span aria-hidden="true">→</span>
              </NextLink>
            </div>
            <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
              {related.map((t, i) => (
                <TemplateCard key={t.slug} item={t} className={i === 2 ? "sm:max-xl:hidden" : undefined} />
              ))}
            </ul>
          </section>
        )}
      </article>
    </DocsLayout>
  );
}
