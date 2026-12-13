"use client";
/** @registry name="team-list" type="block" title="Team List" description="The team as rows: photo or initials, name, role and location, social links, and each bio behind a toggle. Builds on team-grid." */

/**
 * The team as rows in one bordered card. Each row: avatar, name, "role · location", social links and a chevron
 * that opens the bio in place (the links move under the bio on a phone). Shares the section shell, the member
 * type and the Socials links with team-grid.
 */
import { useId, useState } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Socials, TeamSection, type TeamMember, type TeamSectionProps } from "@/components/ui/some-uiux/blocks/marketing/team-grid";

export interface TeamListProps extends TeamSectionProps {
  members: TeamMember[];
}

/** 32px per link and 4px between them, so the links of every row end at the same edge. */
const linksWidth = (n: number) => n * 32 + Math.max(0, n - 1) * 4;

function Row({ m, linkCols }: { m: TeamMember; linkCols: number }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const sub = [m.role, m.meta].filter(Boolean).join(" · ");
  return (
    <li className="px-4 py-4 sm:px-5">
      <div className="flex items-center gap-3">
        <Avatar label={m.name} src={m.avatar} size="lg" shape="circle" decorative />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-semibold tracking-tight">{m.name}</p>
          <p className="truncate text-[14px] text-muted-foreground">{sub}</p>
        </div>
        {linkCols > 0 && (
          <div className="flex flex-none justify-end max-sm:hidden" style={{ width: linksWidth(linkCols) }}>
            <Socials m={m} />
          </div>
        )}
        {m.bio ? (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            aria-label={`${open ? "Hide" : "Show"} bio for ${m.name}`}
            onClick={() => setOpen((o) => !o)}
            className={cn("grid size-8 flex-none cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-foreground/5 hover:text-foreground", focusRing)}
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className={cn("size-4 transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", open && "rotate-180")}>
              <path d="M4 6.5 8 10.5 12 6.5" />
            </svg>
          </button>
        ) : (
          <span aria-hidden="true" className="size-8 flex-none" />
        )}
      </div>
      {m.bio && (
        <div id={id} inert={!open} className={cn("grid transition-[grid-template-rows,opacity] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
          <div className="min-h-0 overflow-hidden">
            <p className="max-w-prose pt-2 pl-[60px] text-[14px] leading-relaxed text-muted-foreground">{m.bio}</p>
            <Socials m={m} className="pt-1 pl-14 sm:hidden" />
          </div>
        </div>
      )}
    </li>
  );
}

/** The team as rows, each bio behind a toggle. */
export function TeamList({ members, ...section }: TeamListProps) {
  const linkCols = Math.max(0, ...members.map((m) => m.links?.length ?? 0));
  return (
    <TeamSection {...section} layout="list">
      <ul className="mx-auto w-full max-w-3xl divide-y overflow-hidden rounded-2xl border border-border bg-card [&>li]:[border-color:color-mix(in_srgb,var(--foreground)_8%,transparent)] [border-color:color-mix(in_srgb,var(--foreground)_9%,transparent)]">
        {members.map((m) => (
          <Row key={m.name} m={m} linkCols={linkCols} />
        ))}
      </ul>
    </TeamSection>
  );
}

export default TeamList;
