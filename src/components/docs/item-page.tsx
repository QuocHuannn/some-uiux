import type { CSSProperties, ReactNode } from "react";
import { slugify } from "@/components/ui/some-uiux/blocks/docs/docs-utils";
import { TOKEN_CLASS, tokenize } from "@/components/ui/some-uiux/code-block/code-block-utils";
import { PickButton } from "@/components/site/pick-button";
import { Stage } from "@/components/site/stage";
import { TakeIt } from "@/components/site/take-it";
import { groundVars, nameVars, type Thing } from "@/components/site/thing";
import { ThingLink } from "@/components/site/thing-link";
import { ThingPic } from "@/components/site/thing-pic";
import { Tile } from "@/components/site/tile";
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
import { HERO_STAGE_LABEL, type HeroStageKind } from "./hero-stage-kinds";
import { Inline } from "./inline";
import { InstallBlock } from "./install-block";
import { ItemIndex, type IndexEntry } from "./item-index";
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

/** Templates to look at next: the rest of this one's kind, filled up from its side (websites or apps) to four. */
function relatedTemplates(slug: string): Thing[] {
  const kind = kindOf(slug);
  if (!kind) return [];
  // After this one in its kind, so walking from page to page goes through all of them.
  const at = kind.items.findIndex((i) => i.slug === slug);
  // The very next one has the foot of the page for itself.
  const same = [...kind.items.slice(at + 2), ...kind.items.slice(0, at)];
  const near = templateGroups().filter((g) => g.side === kind.side && g.id !== kind.id).map((g) => g.items[0]);
  return things([...new Set([...same, ...near].map((i) => i.slug))]).slice(0, 4);
}

/** The opening sentences of a text, up to about `max` characters, and the rest of it. */
function opening(text: string, max = 170): [string, string] {
  const sentences = text.split(/(?<=[.!?])\s+/);
  let n = 1;
  while (n < sentences.length && sentences.slice(0, n + 1).join(" ").length <= max) n++;
  return [sentences.slice(0, n).join(" "), sentences.slice(n).join(" ")];
}

/** Notes on keyboard, focus, touch and assistive tech come before the others. */
const isAccess = (title: string) => /accessib|keyboard|focus|touch/i.test(title);

/** The first lines of a file that say something, as a fading picture of its code (the button beside it is the way in). */
function Peek({ code }: { code: string }) {
  const all = code.trim().split("\n");
  const start = Math.max(0, all.findIndex((l) => l.trim() && !/^["']use client["'];?$/.test(l.trim())));
  return (
    <pre aria-hidden="true" className="ip-pre" data-peek="">
      {tokenize(all.slice(start, start + 12).join("\n"), "tsx").map((line, i) => (
        <div key={i}>{line.map((t, k) => (t.kind === "plain" || t.kind === "inserted" || t.kind === "deleted" ? t.text : <span key={k} className={TOKEN_CLASS[t.kind]}>{t.text}</span>))}</div>
      ))}
    </pre>
  );
}

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="ip-part">
      <h2 id={id} className="site-h3">
        {title}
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

/** Columns that leave no hole in the last row, as far as a count allows it. */
const columns = (n: number) => ({ "--ip-cols": n < 4 ? n : n % 4 === 0 ? 4 : n % 5 === 0 ? 5 : n % 3 === 0 ? 3 : 4 }) as CSSProperties;

/** What goes with the item, or a template is made of: tiles, each with the reason under it; things without a picture as links. */
function Goes({ id, title, list, more }: { id: string; title: string; list: ItemMeta["worksWith"]; more: ReactNode }) {
  const shown = list.filter((w) => EXAMPLES[w.slug]?.length);
  const rest = list.filter((w) => !EXAMPLES[w.slug]?.length);
  return (
    <section aria-labelledby={id} className="ip-wide">
      <header>
        <h2 id={id} className="site-h3">
          {title}
        </h2>
        {more}
      </header>
      {shown.length > 0 && (
        <ul className="ip-goes" style={columns(shown.length)}>
          {shown.map((w) => (
            <li key={w.slug}>
              <Tile thing={thing(w.slug)} />
              <p>
                <Inline text={w.note} />
              </p>
            </li>
          ))}
        </ul>
      )}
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
  // Below the stage less than on it: a small button with a dialog should not stand in an empty field.
  const boxes = exampleBoxes(slug, 400);
  const place = isTemplate ? undefined : placeFor(page, meta.registry[0]);
  const what = meta.registry[0] ? brings(meta.registry[0]) : undefined;
  const taken = await takeIt(slug);
  const [said, more] = opening(meta.description);
  const kits = kitsWith(slug);
  const usage = meta.notes.filter((n) => n.title === "Usage");
  const notes = meta.notes.filter((n) => n.title !== "Usage").sort((a, b) => Number(isAccess(b.title)) - Number(isAccess(a.title)));
  const use = meta.whenToUse.length + meta.whenNotToUse.length + meta.usedFor.length > 0;

  const mates = (kind ? kind.items.map((i) => i.slug) : (category?.pages ?? [])).filter((p) => EXAMPLES[p]?.length);
  const at = mates.indexOf(slug);
  // Round the category and back to its start.
  const mate = (step: number) => (at >= 0 && mates.length > 1 ? PAGES[mates[(at + step + mates.length) % mates.length]] : null);
  const [prev, next] = [mate(-1), mate(1)];
  const where = kind ? { label: kind.label, href: kindHref(kind.id) } : category && { label: category.label, href: category.href };

  const examplesTitle = others.length + (place ? 1 : 0) > 1 ? "More examples" : place ? "On a page" : "Another example";
  const index: IndexEntry[] = [
    { id: use ? "when-to-use" : "about", text: use ? "When to use it" : "About" },
    ...(others.length || place
      ? [{ id: "examples", text: examplesTitle, sub: [...others.map((e) => ({ id: `example-${e.n}`, text: e.title })), ...(place ? [{ id: "in-place", text: HERO_STAGE_LABEL[place] }] : [])] }]
      : []),
    ...(what ? [{ id: "installation", text: "In your repo" }] : []),
    ...usage.map((n) => ({ id: slugify(n.title), text: n.title })),
    ...(meta.props.length ? [{ id: "props", text: "Props" }] : []),
    ...(meta.handles.length ? [{ id: "what-it-handles", text: "What it handles" }] : []),
    ...(meta.states.length ? [{ id: "states", text: "States" }] : []),
    ...notes.map((n) => ({ id: slugify(n.title), text: n.title })),
  ];
  const issue = `${REPO_URL}/issues/new?title=${encodeURIComponent(`[${meta.title}] `)}`;
  const note = (n: { title: string; paragraphs: string[] }) => (
    <Part key={n.title} id={slugify(n.title)} title={n.title}>
      <div className="ip-prose">
        {n.paragraphs.map((p) => (
          <p key={p}>
            <Inline text={p} />
          </p>
        ))}
      </div>
    </Part>
  );
  const allOf = where && (
    <NextLink href={where.href} className="site-link">
      All {mates.length} in {where.label}
    </NextLink>
  );
  const goes = meta.worksWith;
  const related = isTemplate ? relatedTemplates(slug) : [];
  // Without things that go with it (or with one or two) the page ends with the next ones of its category.
  const following = !isTemplate && goes.length < 3 && at >= 0 ? things([...mates.slice(at + 2), ...mates.slice(0, at)].slice(0, 9)) : [];
  const nextThing = next && thing(next.slug);

  return (
    <>
      <CountVisit type="item_view" id={slug} />
      {/* The first example is the one on stage: old links to it lead there. */}
      <div id={examples.length > 1 && first ? `example-${first.n}` : undefined} className="ip-top">
        <Stage
          // Another item is another stage: nothing of the last one's state stays.
          key={slug}
          thing={thing(slug)}
          name={nameFit(meta.title)}
          box={stageBox(slug)}
          heights={isTemplate ? undefined : exampleBoxes(slug)}
          examples={examples.map((e) => ({ n: e.n, title: e.title }))}
          crumbs={kind ? [{ label: "Templates", href: TEMPLATES_HREF }, { label: kind.label, href: kindHref(kind.id) }] : [{ label: "Library", href: "/docs/gallery" }, ...(category ? [{ label: category.label, href: category.href }] : [])]}
          prev={prev}
          next={next}
          place={at >= 0 ? [at + 1, mates.length] : undefined}
          what={said}
          kind={isTemplate ? "site" : "thing"}
        >
          {taken && <TakeIt item={taken} />}
        </Stage>
      </div>

      <article className="ip" style={groundVars(thing(slug).ground)}>
        <ItemIndex items={index} />
        <div className="ip-paper">
          <section aria-label="About" id="about" className="ip-part ip-about">
            {more && <p className="ip-lead" data-long={more.length > 320 ? "" : undefined}>{more}</p>}
            <div className="ip-acts">
              {what && <PickButton slug={slug} title={meta.title} label />}
              <CopyPage slug={slug} sourceUrl={sourceOf(meta.registry[0])} />
              {kits.length > 0 && (
                <p>
                  In the {kits.length === 1 ? "kit" : "kits"}{" "}
                  {kits.map((k, i) => (
                    <span key={k.id}>
                      {i > 0 && (i === kits.length - 1 ? " and " : ", ")}
                      <NextLink href={kitPath(k.id)}>{k.name}</NextLink>
                    </span>
                  ))}
                </p>
              )}
            </div>
            {use && (
              <>
                <h2 id="when-to-use" className="sr-only">
                  When to use it
                </h2>
                <div className="ip-use">
                  <Points title="Good for" points={meta.usedFor} />
                  <Points title="When to use it" points={meta.whenToUse} />
                  <Points title="When to use something else" points={meta.whenNotToUse} />
                </div>
              </>
            )}
          </section>

          {(others.length > 0 || place) && (
            <section aria-labelledby="examples" className="ip-part ip-examples site-g site-live">
              <h2 id="examples" className="site-h3">
                {examplesTitle}
              </h2>
              {others.map((e) => (
                <ExampleCard key={e.n} slug={slug} n={e.n} id={`example-${e.n}`} title={e.title} box={[boxes[e.n]?.[0] ?? 450, boxes[e.n]?.[1] ?? 450]} code={exampleSource(slug, e.file)} kind={isTemplate ? "site" : "thing"} />
              ))}
              {place && first && <ExampleCard slug={slug} n={first.n} id="in-place" title={HERO_STAGE_LABEL[place]} box={place === "beside" ? [620, 760] : [620, 560]} stage={place} />}
            </section>
          )}

          {what && (
            <Part id="installation" title="In your repo">
              <p className="ip-say">One command copies the source into your project. The files are yours to change; nothing stays linked to this site.</p>
              <InstallBlock title={meta.title} brings={what} />
              {first && (
                <div className="ip-first">
                  <h3>The code of the example on stage</h3>
                  <ExampleCode slug={slug} title={first.title} code={exampleSource(slug, first.file)} peek={<Peek code={exampleSource(slug, first.file)} />} />
                </div>
              )}
            </Part>
          )}

          {usage.map(note)}

          {meta.props.length > 0 && (
            <Part id="props" title="Props">
              {meta.props.map((t, i) => (
                <PropsTable key={i} table={t} />
              ))}
            </Part>
          )}

          {meta.handles.length > 0 && (
            <Part id="what-it-handles" title="What it handles">
              <ul className="ip-handles">
                {meta.handles.map((h) => (
                  <li key={h}>
                    <Inline text={h} />
                  </li>
                ))}
              </ul>
            </Part>
          )}

          {meta.states.length > 0 && (
            <Part id="states" title="States">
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
            </Part>
          )}

          {notes.length > 0 && <div className="ip-notes">{notes.map(note)}</div>}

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
        </div>
      </article>

      {goes.length > 0 && <Goes id="works-with" title={isTemplate ? "Made with" : "Goes with"} list={goes} more={following.length || related.length ? null : allOf} />}
      {(following.length >= 4 || related.length > 0) && (
        <section aria-labelledby="more-things" className="ip-wide">
          <header>
            <h2 id="more-things" className="site-h3">
              {kind ? "More templates" : `More in ${where?.label}`}
            </h2>
            {allOf}
          </header>
          {kind ? (
            <div className="ip-goes" style={columns(related.length)}>
              {related.map((t) => (
                <Tile key={t.slug} thing={t} />
              ))}
            </div>
          ) : (
            <Wall things={following} />
          )}
        </section>
      )}

      {nextThing && where && (
        <section aria-label={`Next in ${where.label}`} className="ip-next site-g" style={groundVars(nextThing.ground)}>
          <ThingLink
            slug={nextThing.slug}
            picture={
              <span className="site-pic">
                <ThingPic thing={nextThing} sizes="(min-width: 1020px) 44vw, 100vw" />
              </span>
            }
          >
            <span className="ip-next-name">
              <span>Next in {where.label}</span>
              <span className="site-fit">
                <span className="site-name" style={nameVars(nameFit(nextThing.title))}>
                  {nextThing.title}
                </span>
              </span>
            </span>
          </ThingLink>
          {prev && mates.length > 2 && (
            <NextLink href={`/docs/${prev.slug}`} className="site-link">
              Previous: {prev.title}
            </NextLink>
          )}
        </section>
      )}
    </>
  );
}
