"use client";
/** @registry part-of="template-personal-site" */
/**
 * What stands behind a sentence. The sentence stays as the heading, at the size it had in the introduction. Footnotes sit
 * in the margin where there is one, and open under their paragraph where there is not.
 */
import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from "react";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { ReadingRegion, type ReadingSettings } from "@/components/ui/some-uiux/reading-comfort/reading-comfort";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import type { Block, Entry, Site } from "./personal-site-data";
import { dayText, inline, lengthText } from "./personal-site-utils";

export const SAY = "font-(family-name:--su-serif) font-bold tracking-[-0.018em] text-[clamp(1.9rem,1.05rem+3.75cqi,4.6rem)] leading-[1.13]";
export const LINK = cn("rounded-[2px] underline decoration-(--thread) decoration-2 underline-offset-[0.18em] hover:decoration-4", focusRing);

/** `open` is null where every note stands in the margin already: the number then leads to it and opens nothing. */
function Rich({ text, id, open, onNote }: { text: string; id: string; open: readonly number[] | null; onNote: (n: number) => void }) {
  return inline(text).map((p, i) =>
    "note" in p ? (
      <button
        key={i}
        type="button"
        aria-label={`Footnote ${p.note}`}
        aria-expanded={open?.includes(p.note)}
        aria-controls={`${id}-${p.note}`}
        onClick={() => onNote(p.note)}
        className={cn("relative ms-0.5 inline-block min-w-[1.6em] cursor-pointer rounded-full bg-(--mark) px-[0.4em] text-center align-[0.35em] font-sans text-[0.65em] leading-[1.6] font-bold text-(--mark-ink) after:absolute after:-inset-2.5", focusRing)}
      >
        {p.note}
      </button>
    ) : p.code ? (
      <code key={i} className="rounded-[3px] bg-muted px-[0.3em] py-[0.1em] font-mono text-[0.86em]">
        {p.text}
      </code>
    ) : p.href ? (
      <a key={i} href={p.href} className={LINK}>
        {p.text}
      </a>
    ) : p.em ? (
      <em key={i}>{p.text}</em>
    ) : p.strong ? (
      <strong key={i}>{p.text}</strong>
    ) : (
      p.text
    ),
  );
}

function Body({ entry, blocks }: { entry: Entry; blocks: Block[] }) {
  const id = useId();
  const [opened, setOpened] = useState<number[]>([]);
  const [margin, setMargin] = useState(false);
  const probe = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = probe.current;
    if (!el) return;
    // The probe has a width only where the page has a margin, so the two can never disagree.
    const ro = new ResizeObserver(() => setMargin(el.offsetWidth > 0));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const open = margin ? null : opened;
  const show = (n: number) => {
    const note = () => document.getElementById(`${id}-${n}`);
    if (margin) return note()?.focus();
    setOpened((o) => (o.includes(n) ? o.filter((x) => x !== n) : [...o, n]));
    // It opens under its paragraph, which can be below the edge of a phone.
    if (!opened.includes(n)) requestAnimationFrame(() => note()?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "instant" : "smooth" }));
  };
  const rich = (text: string) => <Rich text={text} id={id} open={open} onNote={show} />;
  /** The notes that belong to a block, right behind it. */
  const notes = (text: string) =>
    inline(text).flatMap((p) =>
      "note" in p && entry.notes?.[p.note]
        ? [
            <aside
              key={p.note}
              id={`${id}-${p.note}`}
              aria-label={`Footnote ${p.note}`}
              tabIndex={-1}
              className={cn(
                "mb-[1.1em] scroll-my-6 outline-none focus:bg-(--mark)/25 border-s-4 border-(--mark) ps-3.5 font-sans text-[0.84em] leading-[1.5] text-foreground",
                "@min-[70rem]/site:col-start-2 @min-[70rem]/site:self-start @min-[70rem]/site:ms-11 @min-[70rem]/site:block @min-[70rem]/site:w-[15.5rem] @min-[70rem]/site:border-s-2 @min-[70rem]/site:text-[15px]",
                !opened.includes(p.note) && "hidden",
              )}
            >
              <span className="font-bold">{p.note}.</span> <Rich text={entry.notes[p.note]!} id={id} open={open} onNote={show} />
            </aside>,
          ]
        : [],
    );
  // In the margin a note shares a row with its block, so a long one makes room and never runs into the next.
  const beside = (key: number, block: ReactNode, text: string) => (
    <div key={key} className="@min-[70rem]/site:grid @min-[70rem]/site:grid-cols-[minmax(0,1fr)_0px]">
      {block}
      {notes(text)}
    </div>
  );
  return (
    <>
      {blocks.map((b, i) => {
        if (typeof b === "string") return beside(i, <p>{rich(b)}</p>, b);
        if ("h" in b) return <h2 key={i}>{rich(b.h)}</h2>;
        if ("list" in b)
          return beside(
            i,
            <ul>
              {b.list.map((l) => (
                <li key={l}>{rich(l)}</li>
              ))}
            </ul>,
            b.list.join(" "),
          );
        if ("quote" in b)
          return beside(
            i,
            <blockquote className="border-(--thread)! text-foreground! italic">
              <p className="mb-[0.3em]!">{rich(b.quote)}</p>
              {b.by && <p className="font-sans text-[0.8em] text-muted-foreground not-italic">{b.by}</p>}
            </blockquote>,
            b.quote,
          );
        return <CodeBlock key={i} code={b.code} language={b.language} filename={b.filename} defaultWrap={false} className="mb-[1.4em] font-sans [&_pre]:text-[14px]" />;
      })}
      <span ref={probe} aria-hidden="true" className="block h-0 w-0 @min-[70rem]/site:w-px" />
    </>
  );
}

export interface PostProps {
  site: Site;
  entry: Entry;
  /** Asked for the text when the entry came without it. */
  getBody?: (slug: string) => Promise<Block[]>;
  settings: ReadingSettings;
  heading: Ref<HTMLHeadingElement>;
  /** Under the text: writing back, the next one. */
  children?: ReactNode;
}

export function Post({ site, entry, getBody, settings, heading, children }: PostProps) {
  const [turn, setTurn] = useState(0);
  const [got, setGot] = useState<{ slug: string; body: Block[] | "error" } | null>(null);
  const ask = !entry.body && !!getBody;
  useEffect(() => {
    if (!ask) return;
    let stale = false;
    getBody!(entry.slug).then(
      (body) => !stale && setGot({ slug: entry.slug, body }),
      () => !stale && setGot({ slug: entry.slug, body: "error" }),
    );
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new function on every render must not ask again
  }, [entry.slug, ask, turn]);
  const mine = got?.slug === entry.slug ? got.body : null;
  const body = entry.body ?? (mine === "error" ? null : mine);
  const labels = entry.topics.map((t) => site.topics.find((x) => x.id === t)?.label ?? t);
  return (
    <article className="su-door">
      <h1 ref={heading} tabIndex={-1} className={cn(SAY, "max-w-[21em] text-pretty outline-none")}>
        {entry.line}
      </h1>
      <p className="mt-5 font-sans text-[15px] text-muted-foreground">
        <time dateTime={entry.day}>{dayText(entry.day, site.locale)}</time>
        {`, ${entry.kind === "piece" ? lengthText(entry) : entry.kind}. ${labels.join(", ")}.`}
      </p>
      {entry.kind === "draft" && (
        <p className="mt-5 max-w-[60ch] border-s-4 border-dashed border-(--thread) ps-4 font-sans text-[16px] leading-relaxed">
          <strong>Not finished.</strong> {entry.missing && `Still missing: ${entry.missing.charAt(0).toLowerCase()}${entry.missing.slice(1)}`}
        </p>
      )}
      <div className="mt-8 @min-[70rem]/site:pe-[18rem]">
        {body ? (
          <ReadingRegion settings={settings} className="su-unfold font-(family-name:--su-serif) text-[18px] [&_[data-su-read]]:mx-0! @min-[44rem]/site:text-[20px] [&_h2]:font-bold!">
            <Body entry={entry} blocks={body} />
          </ReadingRegion>
        ) : mine === "error" ? (
          <div role="alert" className="font-sans">
            <p className="max-w-[50ch] text-[17px] leading-relaxed">The rest of this didn’t arrive. The sentence above is all there is until the signal is back.</p>
            <Button
              size="lg"
              className="mt-4"
              onClick={() => {
                setGot(null);
                setTurn((n) => n + 1);
                (document.activeElement?.closest("article")?.querySelector("h1") as HTMLElement | null)?.focus({ preventScroll: true });
              }}
            >
              Try again
            </Button>
          </div>
        ) : (
          <div role="status" aria-label="Fetching the rest" className="grid max-w-[38rem] gap-3">
            {["w-full", "w-[94%]", "w-[97%]", "w-2/3"].map((w) => (
              <Skeleton key={w} className={cn("h-5 rounded-[3px]", w)} />
            ))}
          </div>
        )}
      </div>
      {children}
    </article>
  );
}
