"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */
/** @registry name="inline-testimonials" type="ui" title="Inline Testimonials" description="Customer quotes woven into a paragraph: the people you mention carry their face in the line, and pressing one parts the text under that line and unfolds what they said, right where you were reading. One quote at a time, with a pointer to whose it is." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/inline-testimonials at dae24ee. */

import { Fragment, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, RowShell, SwapText, useMotionList } from "@/lib/some-uiux/motion";

export interface InlineTestimonial {
  /** The token in the text: {{mara}}. */
  id: string;
  name: string;
  /** What the line calls them, when it is not the full name. */
  short?: string;
  role: string;
  quote: ReactNode;
  /** Face in the line. Left out, their initials show. */
  photo?: string;
  /** A link after the role, such as the full story. */
  href?: string;
  linkLabel?: string;
}

export interface InlineTestimonialsProps {
  /** The paragraph, with {{id}} where a person is named. An id with no testimonial stays as written. */
  text: string;
  testimonials: readonly InlineTestimonial[];
  /** The open quote. */
  open?: string | null;
  defaultOpen?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Type size and measure come from here, e.g. "text-xl leading-8". */
  className?: string;
}

type Piece = { kind: "space" } | { kind: "word"; text: string } | { kind: "person"; id: string; before: string; after: string };

/** Splits the text at its spaces. A person keeps the punctuation that touches them, so a comma never starts a line. */
export function parsePieces(text: string, known: ReadonlySet<string>): Piece[] {
  return text
    .trim()
    .split(/(\s+)/)
    .flatMap((part): Piece[] => {
      if (/^\s+$/.test(part)) return [{ kind: "space" }];
      // Usually one name; "{{ada}}/{{bruno}}" is two, and the slash stays with the first.
      const out: Piece[] = [];
      let before = "";
      for (const m of part.matchAll(/\{\{([\w-]+)\}\}|[^{]+|\{/g)) {
        const last = out.at(-1);
        if (m[1] && known.has(m[1])) {
          out.push({ kind: "person", before, id: m[1], after: "" });
          before = "";
        } else if (last?.kind === "person") last.after += m[0];
        else before += m[0];
      }
      return out.length ? out : [{ kind: "word", text: part }];
    });
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("");

/** Where an open quote sits: after which piece of the text, and how far along the line its pointer is. */
interface Slot {
  id: string;
  at: number;
  x: number;
}

/**
 * InlineTestimonials: a paragraph that makes room for a quote. The quote goes after the last word of the line it was
 * opened from, a place found by measuring, so the lines above and below break exactly where they did before.
 */
export function InlineTestimonials({ text, testimonials, open: openProp, defaultOpen = null, onOpenChange, className }: InlineTestimonialsProps) {
  const [own, setOwn] = useState<string | null>(defaultOpen);
  const people = useMemo(() => new Map(testimonials.map((t) => [t.id, t])), [testimonials]);
  const wanted = openProp !== undefined ? openProp : own;
  const openId = wanted !== null && people.has(wanted) ? wanted : null;
  const pieces = useMemo(() => parsePieces(text, new Set(people.keys())), [text, people]);
  const [slot, setSlot] = useState<Slot | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const uid = useId();

  // Fonts can arrive after the first measure and move the line breaks.
  const [fonts, setFonts] = useState(false);
  useEffect(() => {
    let live = true;
    if (document.fonts?.status === "loading") void document.fonts.ready.then(() => live && setFonts(true));
    return () => {
      live = false;
    };
  }, []);

  // Find the line. Folds are taken out of the flow for the read (and put back before paint), so they cannot bend it.
  useLayoutEffect(() => {
    const host = root.current;
    if (!host) return;
    if (openId === null) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the slot follows a DOM measurement
      setSlot(null);
      return;
    }
    let width = 0;
    const measure = () => {
      const trigger = host.querySelector<HTMLElement>(`[data-su-person="${CSS.escape(openId)}"]`);
      if (!trigger) return;
      width = host.clientWidth;
      const folds = [...host.querySelectorAll<HTMLElement>("[data-su-fold]")];
      folds.forEach((f) => (f.style.display = "none"));
      const line = trigger.getBoundingClientRect();
      const box = host.getBoundingClientRect();
      let at = Number(trigger.dataset.suAt);
      for (const el of host.querySelectorAll<HTMLElement>("[data-su-piece]")) {
        const i = Number(el.dataset.suPiece);
        if (i <= at) continue;
        const r = el.getBoundingClientRect();
        const middle = (r.top + r.bottom) / 2;
        if (middle < line.top || middle > line.bottom) break;
        at = i;
      }
      folds.forEach((f) => (f.style.display = ""));
      // The pointer keeps clear of the quote's rounded corners.
      const x = Math.round(Math.min(width - 24, Math.max(24, line.left + line.width / 2 - box.left)));
      setSlot((s) => (s && s.id === openId && s.at === at && s.x === x ? s : { id: openId, at, x }));
    };
    measure();
    const ro = new ResizeObserver(() => host.clientWidth !== width && measure());
    ro.observe(host);
    return () => ro.disconnect();
  }, [openId, pieces, fonts]);

  // Keyed by place: another person on the same line swaps the words in the open quote, another line folds and unfolds.
  const rows = useMotionList(slot ? [slot] : [], (s) => String(s.at));

  const set = (id: string | null) => {
    if (openProp === undefined) setOwn(id);
    onOpenChange?.(id);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || openId === null) return;
    e.stopPropagation();
    const back = openId;
    set(null);
    root.current?.querySelector<HTMLElement>(`[data-su-person="${CSS.escape(back)}"]`)?.focus({ preventScroll: true });
  };

  return (
    <div ref={root} onKeyDown={onKeyDown} className={cn("relative text-[17px] leading-[1.75] text-foreground", className)}>
      <MotionStyle />
      {pieces.map((p, i) => {
        const row = rows.find((r) => r.item.at === i);
        const person = p.kind === "person" ? people.get(p.id)! : null;
        const on = person !== null && person.id === openId;
        return (
          <Fragment key={i}>
            {p.kind === "space" ? (
              " "
            ) : p.kind === "word" ? (
              <span data-su-piece={i}>{p.text}</span>
            ) : (
              <span data-su-piece={i} className="whitespace-nowrap">
                {p.before}
                <button
                  type="button"
                  data-su-person={person!.id}
                  data-su-at={i}
                  aria-expanded={on}
                  aria-controls={on ? `${uid}-quote` : undefined}
                  aria-label={`${person!.short ?? person!.name}, read their quote`}
                  onClick={() => set(on ? null : person!.id)}
                  className={cn("group/person relative mx-[0.08em] inline-flex cursor-pointer items-baseline gap-[0.32em] rounded-[0.35em] font-medium before:absolute before:inset-x-0 before:-inset-y-1 pointer-coarse:before:-inset-y-2.5", focusRing)}
                >
                  <span aria-hidden="true" className={cn("grid size-[1.3em] flex-none place-items-center self-center overflow-hidden rounded-full bg-muted text-[1em] ring-1 transition-shadow duration-(--su-dur) motion-reduce:transition-none", on ? "ring-2 ring-foreground" : "ring-foreground/15")}>
                    {person!.photo ? <img src={person!.photo} alt="" draggable={false} className="size-full object-cover" /> : <span className="text-[0.55em] font-semibold text-muted-foreground">{initials(person!.name)}</span>}
                  </span>
                  <span className={cn("underline decoration-[1.5px] underline-offset-[0.22em] transition-[text-decoration-color] duration-(--su-dur) motion-reduce:transition-none", on ? "decoration-foreground" : "decoration-foreground/30 group-hover/person:decoration-foreground/70")}>{person!.short ?? person!.name}</span>
                </button>
                {p.after}
              </span>
            )}
            {row ? <Quote row={row} person={people.get(row.item.id)} x={row.item.x} id={row.exiting ? undefined : `${uid}-quote`} /> : null}
          </Fragment>
        );
      })}
    </div>
  );
}

function Quote({ row, person, x, id }: { row: { entering: boolean; exiting: boolean }; person: InlineTestimonial | undefined; x: number; id?: string }) {
  if (!person) return null;
  return (
    <div data-su-fold="">
      <RowShell row={row} as="div">
        <figure id={id} className="relative my-0 py-3">
          {/* The pointer slides along to whoever is speaking. */}
          <span aria-hidden="true" className="absolute top-[7px] left-0 size-3 rounded-[2px] bg-muted transition-[translate] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none" style={{ translate: `${x - 6}px`, rotate: "45deg" }} />
          <div className="relative rounded-xl bg-muted px-5 py-4">
            <SwapText value={person.id} className="block w-full">
              <blockquote className="m-0 text-[0.94em] leading-[1.6] text-pretty">{person.quote}</blockquote>
              <figcaption className="mt-2 flex flex-wrap items-baseline gap-x-2 text-[13px] leading-5 text-muted-foreground">
                <span className="font-medium text-foreground">{person.name}</span>
                <span>{person.role}</span>
                {person.href ? (
                  <a href={person.href} className={cn("rounded-sm font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground", focusRing)}>
                    {person.linkLabel ?? "Read the story"}
                  </a>
                ) : null}
              </figcaption>
            </SwapText>
          </div>
        </figure>
      </RowShell>
    </div>
  );
}

export default InlineTestimonials;
