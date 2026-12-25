"use client";
/** @registry name="team-showcase" type="block" title="Team Showcase" description="The team in four layouts: a portrait gallery, a filmstrip that snaps, a directory of expanding rows, or a spotlight with a picker. Profiles open in place, with a copy-email button. Builds on team-grid." */

/**
 * TeamShowcase: the people as portraits. `variant` picks the layout:
 *  - "gallery": a wrapped grid of portrait cards, each opens its profile in place;
 *  - "filmstrip": the same cards in one row that scrolls sideways and snaps, with arrow buttons;
 *  - "directory": rows with a small photo, name, role and location that expand;
 *  - "spotlight": one large portrait and profile, switched with a picker of small photos.
 * A member with an email link gets a Copy email button; the other links show as icons. Without a photo the
 * portrait shows initials on a neutral tile.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { initials } from "@/components/ui/some-uiux/avatar";
import { socialOf } from "@/lib/some-uiux/social";
import { Socials, TeamSection, type TeamMember, type TeamSectionProps } from "@/components/ui/some-uiux/blocks/marketing/team-grid";

export type TeamShowcaseVariant = "gallery" | "filmstrip" | "directory" | "spotlight";

export interface TeamShowcaseProps extends TeamSectionProps {
  members: TeamMember[];
  /** Layout. Default "gallery". */
  variant?: TeamShowcaseVariant;
}

/** The first email link of a member, as a bare address. */
const emailOf = (m: TeamMember) => {
  const l = m.links?.find((x) => socialOf(x.href, x.kind).kind === "email");
  return l ? l.href.replace(/^mailto:/i, "") : undefined;
};

/** The member's links without the email one (it becomes the Copy email button). */
const withoutEmail = (m: TeamMember): TeamMember => ({ ...m, links: m.links?.filter((l) => socialOf(l.href, l.kind).kind !== "email") });

const sub = (m: TeamMember) => [m.role, m.meta].filter(Boolean).join(" · ");

function Chevron({ open }: { open?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className={cn("size-4 transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", open && "rotate-180")}>
      <path d="M4 6.5 8 10.5 12 6.5" />
    </svg>
  );
}

/** A portrait box: the photo, or the initials on a neutral tile. The caller sets size and radius. */
function Portrait({ m, className }: { m: TeamMember; className?: string }) {
  return (
    <div className={cn("relative grid place-items-center overflow-hidden bg-muted font-semibold text-muted-foreground", className)}>
      {m.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element -- the kit is framework-neutral; a Next app can pass an optimized URL
        <img src={m.avatar} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      ) : (
        <span aria-hidden="true">{initials(m.name)}</span>
      )}
    </div>
  );
}

function CopyEmail({ m }: { m: TeamMember }) {
  const email = emailOf(m);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!email) return null;
  const copy = async () => {
    try {
      await writeClipboard(email);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked */
    }
  };
  return (
    <>
      <button type="button" onClick={copy} className={cn("inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[9px] px-2.5 text-[13px] font-medium text-foreground shadow-[0_0_0_1px_var(--border)] hover:bg-foreground/5", focusRing)}>
        {copied ? (
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m3.5 8.5 3 3 6-7" />
          </svg>
        ) : (
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="5.5" y="5.5" width="8" height="8" rx="1.8" />
            <path d="M10.5 5.5V4a1.8 1.8 0 0 0-1.8-1.8H4A1.8 1.8 0 0 0 2.2 4v4.7A1.8 1.8 0 0 0 4 10.5h1.5" />
          </svg>
        )}
        {copied ? "Copied" : "Copy email"}
        <span className="sr-only"> for {m.name}</span>
      </button>
      <span role="status" className="sr-only">
        {copied ? `Email of ${m.name} copied` : ""}
      </span>
    </>
  );
}

/** The opened profile: bio, then the Copy email button and the icon links. */
function Profile({ m, className }: { m: TeamMember; className?: string }) {
  const rest = withoutEmail(m);
  return (
    <div className={cn("flex flex-col items-start gap-3", className)}>
      {m.bio && <p className="text-pretty text-[14px] leading-relaxed text-muted-foreground">{m.bio}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <CopyEmail m={m} />
        <Socials m={rest} />
      </div>
    </div>
  );
}

const CARD =
  "group/card flex min-w-0 flex-col gap-3 rounded-2xl border bg-card p-2 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none hover:border-[color-mix(in_srgb,var(--accent-color,var(--primary))_45%,var(--border))] focus-within:border-[color-mix(in_srgb,var(--accent-color,var(--primary))_45%,var(--border))]";

/** A portrait card whose profile opens under the name. */
function Card({ m, className }: { m: TeamMember; className?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li className={cn(CARD, className)}>
      <Portrait m={m} className="aspect-[4/5] rounded-xl text-[28px]" />
      <div className="flex items-start gap-2 px-1.5 pb-1">
        <div className="min-w-0 flex-1">
          <h3 className="font-heading truncate text-[15px] leading-5 font-semibold">{m.name}</h3>
          <p className="truncate text-[13.5px] leading-5 text-muted-foreground">{sub(m)}</p>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          aria-label={`${open ? "Hide" : "Show"} profile of ${m.name}`}
          onClick={() => setOpen((o) => !o)}
          className={cn("grid size-8 flex-none cursor-pointer place-items-center rounded-[9px] text-muted-foreground hover:bg-foreground/5 hover:text-foreground", focusRing)}
        >
          <Chevron open={open} />
        </button>
      </div>
      <div id={id} hidden={!open} className="px-1.5 pb-2">
        <Profile m={m} />
      </div>
    </li>
  );
}

function Gallery({ members }: { members: TeamMember[] }) {
  return (
    <ul className="mx-auto flex max-w-[60rem] flex-wrap items-start justify-center gap-3">
      {members.map((m) => (
        <Card key={m.name} m={m} className="basis-[calc((100%-0.75rem)/2)] @[760px]:basis-[calc((100%-1.5rem)/3)]" />
      ))}
    </ul>
  );
}

function Filmstrip({ members }: { members: TeamMember[] }) {
  const strip = useRef<HTMLUListElement>(null);
  const step = (dir: 1 | -1) => {
    const el = strip.current;
    if (!el) return;
    const card = el.querySelector("li");
    const w = (card?.getBoundingClientRect().width ?? 240) + 16;
    el.scrollBy({ left: dir * w, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const arrow = "grid size-9 cursor-pointer place-items-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground";
  return (
    <div className="flex flex-col gap-4">
      <ul ref={strip} tabIndex={0} aria-label="Team members, scroll sideways" className={cn("-mx-4 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-4 pb-2 scroll-px-4 [scrollbar-width:thin] sm:-mx-6 sm:px-6 sm:scroll-px-6", focusRing)}>
        {members.map((m) => (
          <Card key={m.name} m={m} className="w-[15rem] flex-none snap-start" />
        ))}
      </ul>
      <div className="flex justify-end gap-2">
        <button type="button" aria-label="Scroll left" onClick={() => step(-1)} className={cn(arrow, focusRing)}>
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10 3.5 5.5 8 10 12.5" />
          </svg>
        </button>
        <button type="button" aria-label="Scroll right" onClick={() => step(1)} className={cn(arrow, focusRing)}>
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 3.5 10.5 8 6 12.5" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function DirectoryRow({ m }: { m: TeamMember }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className={cn("flex w-full cursor-pointer items-center gap-4 py-3 text-left", focusRing)}>
          <Portrait m={m} className="size-12 flex-none rounded-xl text-[15px]" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-heading text-[16px] font-semibold">{m.name}</span>
            <span className="block truncate text-[14px] text-muted-foreground">{m.role}</span>
          </span>
          {m.meta && <span className="hidden text-[14px] text-muted-foreground @[560px]:block">{m.meta}</span>}
          <span className="text-muted-foreground">
            <Chevron open={open} />
          </span>
        </button>
      </h3>
      <div id={id} hidden={!open} className="pb-4 pl-16">
        <Profile m={m} />
      </div>
    </li>
  );
}

function Directory({ members }: { members: TeamMember[] }) {
  return (
    <ul className="mx-auto w-full max-w-3xl divide-y border-y">
      {members.map((m) => (
        <DirectoryRow key={m.name} m={m} />
      ))}
    </ul>
  );
}

function Spotlight({ members }: { members: TeamMember[] }) {
  const [i, setI] = useState(0);
  const uid = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const m = members[i] ?? members[0];
  if (!m) return null;
  const onKey = (e: KeyboardEvent) => {
    const n = members.length;
    const next = e.key === "ArrowRight" || e.key === "ArrowDown" ? (i + 1) % n : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (next === null) return;
    e.preventDefault();
    setI(next);
    tabs.current[next]?.focus();
  };
  return (
    <div className="grid gap-8 @[760px]:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] @[760px]:gap-12">
      <Portrait m={m} className="aspect-[16/10] rounded-2xl border border-border text-[28px] @[760px]:aspect-[4/5]" />
      <div className="flex min-w-0 flex-col justify-between gap-8">
        <div role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${i}`} aria-live="polite" className="flex flex-col gap-4">
          <div>
            <h3 className="font-heading text-[28px] leading-9 font-semibold">{m.name}</h3>
            <p className="text-[16px] text-muted-foreground">{sub(m)}</p>
          </div>
          <Profile m={m} />
        </div>
        <div role="tablist" aria-label="Choose a person" onKeyDown={onKey} className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 py-1 [scrollbar-width:thin] @[760px]:mx-0 @[760px]:flex-wrap @[760px]:overflow-visible @[760px]:px-0">
          {members.map((p, k) => (
            <button
              key={p.name}
              ref={(el) => {
                tabs.current[k] = el;
              }}
              type="button"
              role="tab"
              id={`${uid}-tab-${k}`}
              aria-selected={k === i}
              aria-controls={`${uid}-panel`}
              aria-label={p.name}
              title={p.name}
              tabIndex={k === i ? 0 : -1}
              onClick={() => setI(k)}
              className={cn("flex-none cursor-pointer snap-start rounded-xl p-0.5 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", focusRing, k === i ? "opacity-100 ring-2 ring-foreground" : "opacity-60 hover:opacity-100")}
            >
              <Portrait m={p} className="size-12 rounded-[10px] text-[15px]" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The team in a portrait gallery, a filmstrip, a directory or a spotlight. */
export function TeamShowcase({ members, variant = "gallery", ...section }: TeamShowcaseProps): ReactNode {
  return (
    <TeamSection {...section} layout={variant}>
      {variant === "filmstrip" ? <Filmstrip members={members} /> : variant === "directory" ? <Directory members={members} /> : variant === "spotlight" ? <Spotlight members={members} /> : <Gallery members={members} />}
    </TeamSection>
  );
}

export default TeamShowcase;
