import type { ReactNode } from "react";
import { slugify } from "@/components/ui/some-uiux/blocks/docs/docs-utils";
import { HeadGround } from "@/components/site/head-ground";
import { Head } from "@/components/site/take-head";
import { TakeIt } from "@/components/site/take-it";
import { groundVars, type Thing } from "@/components/site/thing";
import { ThingLink } from "@/components/site/thing-link";
import { ThingPic } from "@/components/site/thing-pic";
import { CountVisit } from "@/components/site/visits";
import { Wall } from "@/components/site/wall";
import { EXAMPLES, PAGES, type PageEntry } from "@/content/index.generated";
import { loadMeta } from "@/content/loaders.generated";
import type { ItemMeta } from "@/content/types";
import { brings, isBackground } from "@/lib/brings";
import { categoryOf } from "@/lib/docs";
import { exampleBoxes } from "@/lib/example-boxes";
import { nameFit, stageBox, thing, things } from "@/lib/grounds";
import { kitPath } from "@/lib/kit-paths";
import { kitsWith } from "@/lib/kits";
import { exampleSource } from "@/lib/page-markdown";
import { ISSUES_URL, REPO_URL } from "@/lib/site";
import { takeIt } from "@/lib/take-it";
import { kindHref, kindOf, templateGroups, TEMPLATES_HREF } from "@/lib/templates";
import registry from "../../../registry.json";
import { CopyPage } from "./copy-page";
import { ExampleCard, ExampleCode } from "./example-card";
import { Fold } from "./fold";
import { HERO_STAGE_LABEL, type HeroStageKind } from "./hero-stage-kinds";
import { Inline } from "./inline";
import { InstallBlock } from "./install-block";
import { ItemSections, type Section } from "./item-sections";
import { ItemStage } from "./item-stage";
import { NextLink } from "./next-link";
import { PropsTable } from "./props-table";
import "./item.css";

const sourceOf = (name: string | undefined) => {
  const file = (registry.items as { name: string; files?: { path: string }[] }[]).find((i) => i.name === name)?.files?.[0]?.path;
  return file ? `${REPO_URL}/blob/main/${file}` : REPO_URL;
};

/**
 * Where a page also shows its first example, by category: a background behind a sample hero, an illustration beside one,
 * a marketing hero at the top of a sample page. New items in those categories get it without a change here.
 */
function placeFor(page: PageEntry, name: string | undefined): HeroStageKind | undefined {
  if (page.category === "Backgrounds") return name && isBackground(name) ? "behind" : "page";
  if (page.category === "Illustrations") return "beside";
  if (page.category === "Marketing" && /(^|-)hero(-|$)/.test(page.slug)) return "page";
  return undefined;
}

/** Templates to look at next: the rest of this one's kind, filled up from its side (websites or apps) to five. */
function relatedTemplates(slug: string): Thing[] {
  const kind = kindOf(slug);
  if (!kind) return [];
  // After this one in its kind, so walking from page to page goes through all of them.
  const at = kind.items.findIndex((i) => i.slug === slug);
  // The very next one has the foot of the page for itself.
  const same = [...kind.items.slice(at + 2), ...kind.items.slice(0, at)];
  const near = templateGroups().filter((g) => g.side === kind.side && g.id !== kind.id).map((g) => g.items[0]);
  return things([...new Set([...same, ...near].map((i) => i.slug))]).slice(0, 5);
}

/**
 * What a text says first, in one or two short sentences, and what is left to read. A long first sentence ends at its colon
 * or dash, where the list begins; then the whole text is left.
 */
function opening(text: string, max = 130): [string, string] {
  const sentences = text.split(/(?<=[.!?])\s+/);
  if (sentences[0].length > max) {
    const head = sentences[0].match(/^.{12,}?(?=: |; | - | – )/)?.[0];
    return head ? [`${head}.`, text] : [sentences[0], sentences.slice(1).join(" ")];
  }
  let n = 1;
  while (n < sentences.length && sentences.slice(0, n + 1).join(" ").length <= max) n++;
  return [sentences.slice(0, n).join(" "), sentences.slice(n).join(" ")];
}

/** Notes on keyboard, focus, touch and assistive tech come before the others. */
const isAccess = (title: string) => /accessib|keyboard|focus|touch/i.test(title);

function Part({ id, title, count, children }: { id: string; title: string; count?: number; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="ip-part">
      <h2 id={id} className="ip-h2">
        {title}
        {count !== undefined && <span> {count}</span>}
      </h2>
      {children}
    </section>
  );
}

function Points({ title, points }: { title: string; points: string[] }) {
  if (!points.length) return null;
  return (
    <div>
      <h3>{title}</h3>
      <ul>
        {points.map((p) => (
          <li key={p}>
            <Inline text={p} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A note without its marks, for a tile. */
const plain = (text: string) => text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replaceAll("`", "");

/** What goes with the item, or a template is made of: tiles that say why, rows of them on a phone; things without a picture as links. */
function Goes({ id, title, list, more }: { id: string; title: string; list: ItemMeta["worksWith"]; more?: ReactNode }) {
  const shown = list.filter((w) => EXAMPLES[w.slug]?.length);
  const rest = list.filter((w) => !EXAMPLES[w.slug]?.length);
  return (
    <section aria-labelledby={id} className="ip-part">
      <header>
        <h2 id={id} className="ip-h2">
          {title}
        </h2>
        {more}
      </header>
      {shown.length > 0 && <Wall className="ip-goes" clips={false} things={shown.map((w) => ({ ...thing(w.slug), line: plain(w.note) }))} />}
      {rest.length > 0 && (
        <ul className="ip-goes-too">
          {rest.map((w) => (
            <li key={w.title}>
              {PAGES[w.slug] ? <NextLink href={`/docs/${w.slug}`}>{w.title}</NextLink> : <b>{w.title}</b>} <Inline text={w.note} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The one before or after in the category, with its picture. */
function Neighbour({ slug, word }: { slug: string; word: string }) {
  const t = thing(slug);
  return (
    <div className="ip-neighbour site-g" data-word={word} style={groundVars(t.ground)}>
      <ThingLink
        slug={slug}
        picture={
          <span className="site-pic">
            <ThingPic thing={t} sizes="220px" />
          </span>
        }
      >
        <span>
          <span>{word}</span>
          <b>{t.title}</b>
        </span>
      </ThingLink>
    </div>
  );
}

/** An item, a template or a flow: the thing on its stage, then its paperwork in the order people need it. */
export async function ItemPage({ slug }: { slug: string }) {
  const page = PAGES[slug];
  const meta = (await loadMeta[slug]()).default;
  const category = categoryOf(slug);
  // Templates are found by the kind of site they are for (/templates), not by their sidebar category.
  const kind = meta.section === "Templates" ? kindOf(slug) : undefined;
  const isTemplate = meta.section === "Templates";
  const examples = EXAMPLES[slug] ?? [];
  const [first, ...others] = examples;
  const boxes = isTemplate ? {} : exampleBoxes(slug);
  const place = isTemplate ? undefined : placeFor(page, meta.registry[0]);
  const what = meta.registry[0] ? brings(meta.registry[0]) : undefined;
  const taken = await takeIt(slug);
  const [said, more] = opening(meta.description);
  const kits = kitsWith(slug);
  const usage = meta.notes.filter((n) => n.title === "Usage");
  const notes = meta.notes.filter((n) => n.title !== "Usage").sort((a, b) => Number(isAccess(b.title)) - Number(isAccess(a.title)));
  // A box for everything but a template, which fills a window; the first example's is there before it is measured.
  const box = (n: number) => (isTemplate ? undefined : (boxes[n] ?? { heights: [450, 450, 450, 450, 450], strips: [0, 0] }));

  const mates = (kind ? kind.items.map((i) => i.slug) : (category?.pages ?? [])).filter((p) => EXAMPLES[p]?.length);
  const at = mates.indexOf(slug);
  // Round the category and back to its start.
  const mate = (step: number) => (at >= 0 && mates.length > 1 ? PAGES[mates[(at + step + mates.length) % mates.length]] : null);
  const [prev, next] = [mate(-1), mate(1)];
  const where = kind ? { label: kind.label, href: kindHref(kind.id) } : category && { label: category.label, href: category.href };

  const details = meta.handles.length + meta.states.length + meta.notes.length > 0;
  const goes = meta.worksWith;
  const goesTitle = isTemplate ? "Made with" : "Goes with";
  const count = others.length + (place ? 1 : 0);
  const sections: Section[] = [
    { id: "demo", text: "Demo" },
    ...(count ? [{ id: "examples", text: "More examples", count }] : []),
    ...(meta.props.length ? [{ id: "props", text: "Props", count: meta.props.reduce((n, t) => n + t.rows.length, 0) }] : []),
    ...(what ? [{ id: "installation", text: "In your repo" }] : []),
    { id: "when-to-use", text: "When to use it" },
    ...(details ? [{ id: "details", text: "Details" }] : []),
    ...(goes.length ? [{ id: "works-with", text: goesTitle }] : []),
  ];
  const issue = `${REPO_URL}/issues/new?title=${encodeURIComponent(`[${meta.title}] `)}`;
  const note = (n: { title: string; paragraphs: string[] }) => (
    <Fold key={n.title} id={slugify(n.title)} title={n.title}>
      <div className="ip-prose">
        {n.paragraphs.map((p) => (
          <p key={p}>
            <Inline text={p} />
          </p>
        ))}
      </div>
    </Fold>
  );
  const allOf = where && (
    <NextLink href={where.href} className="site-link">
      All {mates.length} in {where.label}
    </NextLink>
  );
  const related = isTemplate ? relatedTemplates(slug) : [];
  // Without things that go with it (or with one or two) the page ends with the next ones of its category.
  const following = !isTemplate && goes.length < 3 && at >= 0 ? things([...mates.slice(at + 2), ...mates.slice(0, at)].slice(0, 5)) : [];

  return (
    <div className="ip site-g site-live" style={groundVars(thing(slug).ground)}>
      <HeadGround ground={thing(slug).ground} live />
      <CountVisit type="item_view" id={slug} />
      {/* The first example is the one shown above: old links to it lead there, and links to "examples" when it is the only one. */}
      <span id={examples.length > 1 ? `example-${first.n}` : count ? undefined : "examples"} className="ip-anchor" />
      <ItemStage
        // Another item is another stage: nothing of the last one's state stays.
        key={slug}
        thing={thing(slug)}
        head={
          <Head
            crumbs={kind ? [{ label: "Templates", href: TEMPLATES_HREF }, { label: kind.label, href: kindHref(kind.id) }] : [{ label: "Library", href: "/docs/gallery" }, ...(category ? [{ label: category.label, href: category.href }] : [])]}
            prev={prev && { href: `/docs/${prev.slug}`, title: prev.title }}
            next={next && { href: `/docs/${next.slug}`, title: next.title }}
            place={at >= 0 ? [at + 1, mates.length] : undefined}
            title={meta.title}
            name={nameFit(meta.title)}
            what={said}
          />
        }
        take={taken && <TakeIt item={taken} />}
        sections={<ItemSections sections={sections} />}
        copy={<CopyPage slug={slug} sourceUrl={sourceOf(meta.registry[0])} />}
        code={<ExampleCode slug={slug} title={first.title} code={exampleSource(slug, first.file)} />}
        examples={examples.map((e) => ({ n: e.n, title: e.title, box: box(e.n) }))}
        still={stageBox(slug)}
        prev={prev?.slug}
        next={next?.slug}
      />

      <article className="ip-paper">
        {count > 0 && (
          <Part id="examples" title="More examples" count={count}>
            {others.map((e) => (
              <ExampleCard key={e.n} slug={slug} n={e.n} id={`example-${e.n}`} title={e.title} box={box(e.n)} code={exampleSource(slug, e.file)} />
            ))}
            {place && <ExampleCard slug={slug} n={first.n} id="in-place" title={HERO_STAGE_LABEL[place]} box={{ heights: place === "beside" ? [760, 760, 620, 620, 620] : [560, 560, 620, 620, 620], strips: [0, 0] }} stage={place} />}
          </Part>
        )}

        {meta.props.length > 0 && (
          <Part id="props" title="Props">
            {meta.props.map((t, i) => (
              <PropsTable key={i} table={t} />
            ))}
          </Part>
        )}

        {what && (
          <Part id="installation" title="In your repo">
            <InstallBlock title={meta.title} brings={what} />
          </Part>
        )}

        <Part id="when-to-use" title="When to use it">
          {more && <p className="ip-say">{more}</p>}
          <div className="ip-use">
            <Points title="Good for" points={meta.usedFor} />
            <Points title="Use it when it is" points={meta.whenToUse} />
            <Points title="Use something else for" points={meta.whenNotToUse} />
          </div>
          {kits.length > 0 && (
            <p>
              In the {kits.length === 1 ? "kit" : "kits"}{" "}
              {kits.map((k, i) => (
                <span key={k.id}>
                  {i > 0 && (i === kits.length - 1 ? " and " : ", ")}
                  <NextLink href={kitPath(k.id)}>{k.name}</NextLink>
                </span>
              ))}
              .
            </p>
          )}
        </Part>

        {details && (
          <Part id="details" title="Details">
            <div className="ip-details">
              {usage.map(note)}
              {meta.handles.length > 0 && (
                <Fold id="what-it-handles" title="What it handles">
                  <ul className="ip-handles">
                    {meta.handles.map((h) => (
                      <li key={h}>
                        <Inline text={h} />
                      </li>
                    ))}
                  </ul>
                </Fold>
              )}
              {meta.states.length > 0 && (
                <Fold id="states" title="States">
                  <ul aria-label="States" className="ip-states">
                    {meta.states.map((s) => (
                      <li key={s.state}>
                        <b>{s.state}</b>
                        <span>
                          <Inline text={s.moves} />
                        </span>
                        {s.timing !== "-" && <span>{s.timing}</span>}
                      </li>
                    ))}
                  </ul>
                </Fold>
              )}
              {notes.map(note)}
            </div>
          </Part>
        )}

        <p className="ip-help">
          Stuck on {meta.title}, or found something off?{" "}
          <a href={issue} target="_blank" rel="noopener noreferrer">
            Report an issue
          </a>
          , look at the{" "}
          <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer">
            open ones
          </a>{" "}
          or read the{" "}
          <a href={sourceOf(meta.registry[0])} target="_blank" rel="noopener noreferrer">
            source on GitHub
          </a>
          .
        </p>

        {goes.length > 0 && <Goes id="works-with" title={goesTitle} list={goes} />}
        {(following.length >= 4 || related.length > 0) && (
          <section aria-labelledby={kind ? "more-templates" : "more-things"} className="ip-part">
            <h2 id={kind ? "more-templates" : "more-things"} className="ip-h2">
              {kind ? "More templates" : `More in ${where?.label}`}
            </h2>
            <Wall things={kind ? related : following} rows={1} />
          </section>
        )}
        {where && (
          <nav aria-label={`Around it in ${where.label}`} className="ip-around">
            {next && <Neighbour slug={next.slug} word="Next" />}
            {prev && mates.length > 2 && <Neighbour slug={prev.slug} word="Previous" />}
            {allOf}
          </nav>
        )}
      </article>
    </div>
  );
}
