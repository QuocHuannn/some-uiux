"use client";
/** @registry name="git-readback" type="ui" title="Git Readback" description="Reads back what a destructive git command will throw away before it runs. ForcePushReadback lists the remote commits a force push drops, marks other people’s work and protected branches, builds a --force-with-lease command pinned to the tip you saw, and asks for the branch name only when someone else’s work is at stake. DiscardReadback reads git status for reset --hard, clean, checkout or restore of paths and stash drop: edited files with line counts, untracked and ignored files (keys first), commits the branch moves past, what stays, and Stash first." */
/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/force-push-confirm/force-push-confirm.tsx and registry/default/reset-hard-readback/reset-hard-readback.tsx @51b9077. */

/**
 * Git Readback: two cards for the moment before a coding agent (or a person) runs a git command that cannot be undone.
 * Both say the consequence in one sentence first, then list exactly what goes, then what stays, then the actions, and
 * both work from data you already have (the lost commits, `git status --porcelain`, `git diff --numstat`). The parsing is
 * pure and exported (`reviewForcePush`, `whatWillBeLost`, `parseGitCommand`…) for agents to call without the UI.
 *
 * ForcePushReadback: commits by other people (and co-authors) come first, highlighted. A protected branch or someone
 * else's work asks for the branch name to be typed; typing another known branch says so. If the remote tip changes
 * while open, what was typed is cleared (it was a yes to a different list) and a notice says where it moved. The lease
 * is on by default and the exact command is shown with Copy.
 *
 * DiscardReadback: groups lost files by kind with +/- counts, sorts ignored files that are hard to get back (.env, keys,
 * local databases) first and folds rebuildable folders into one line, marks unpushed commits and a detached HEAD, gives
 * the id that recovers a dropped stash, says what the command will not touch, and offers Stash first; once stashed, the
 * run button says what is still at risk.
 *
 * Changes from the source: one kit card for both (one sentence, sections, a footer), no "how hard to get back"
 * percentage (it was a guess dressed as a number), lists that expand and collapse with one toggle that never unmounts,
 * Confirm as aria-disabled that sends focus to the branch field (the source disabled it, which dropped focus when the
 * remote moved), focus to Run after Stash first, Copy through the kit clipboard helper with its timer cleared on
 * unmount, relative ages read after mount, and one polite live region per card.
 */

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import { fieldClass } from "../field-class";
import { commitAge, isFullSha, leaseCommand, reviewForcePush, typedBranchMatches, type ForcePushInput } from "./force-push";
import { stashFirstCommand, whatWillBeLost, type Commit, type LostFile, type StashEntry } from "./git-loss";

export { commitAge, isFullSha, leaseCommand, matchBranch, reviewForcePush, typedBranchMatches, type ForcePushInput, type ForcePushReview, type PushIdentity, type RemoteCommit } from "./force-push";
export { matchPathspec, parseGitCommand, parseLog, parseNumstat, parsePorcelain, stashFirstCommand, unquotePath, whatWillBeLost, type Commit, type GitOp, type GitStatus, type LossReport, type LostFile, type LostReason, type ParsedGitCommand, type StashEntry, type StatusEntry } from "./git-loss";

type Tone = "danger" | "warning" | "safe" | "neutral";

const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m));
const plural = (n: number, one: string, many: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
const short = (sha?: string) => (sha ?? "").slice(0, 7);

const INK: Record<Tone, string> = {
  danger: "text-red-700 dark:text-red-300",
  warning: "text-amber-800 dark:text-amber-200",
  safe: "text-emerald-700 dark:text-emerald-400",
  neutral: "text-foreground",
};
const CHIP: Record<Exclude<Tone, "neutral">, string> = {
  danger: "bg-red-500/10 text-red-700 shadow-[inset_0_0_0_1px_rgb(239_68_68/0.22)] dark:bg-red-400/12 dark:text-red-300",
  warning: "bg-amber-500/10 text-amber-800 shadow-[inset_0_0_0_1px_rgb(217_119_6/0.25)] dark:bg-amber-400/12 dark:text-amber-200",
  safe: "bg-emerald-500/10 text-emerald-700 shadow-[inset_0_0_0_1px_rgb(16_185_129/0.25)] dark:bg-emerald-400/12 dark:text-emerald-300",
};

function Glyph({ tone }: { tone: Tone }) {
  const cls = cn("mt-0.5 size-4 flex-none", tone === "neutral" ? "text-muted-foreground" : INK[tone]);
  if (tone === "safe")
    return (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cls}>
        <circle cx="8" cy="8" r="6.25" />
        <path d="M5.4 8.2l1.8 1.8 3.4-3.7" />
      </svg>
    );
  if (tone === "danger")
    return (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cls}>
        <path d="M5.2 1.9h5.6l3.3 3.3v5.6l-3.3 3.3H5.2L1.9 10.8V5.2z" />
        <path d="M8 5.3v3.2M8 10.5v.05" />
      </svg>
    );
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cls}>
      {tone === "warning" ? (
        <>
          <path d="M8 2.2l6 10.6H2z" />
          <path d="M8 6.6v2.6M8 11v.05" />
        </>
      ) : (
        <>
          <circle cx="8" cy="8" r="6.25" />
          <path d="M8 7.25v3.5M8 5.2v.05" />
        </>
      )}
    </svg>
  );
}

function Chip({ tone, children }: { tone: Exclude<Tone, "neutral">; children: ReactNode }) {
  return <span className={cn("inline-flex max-w-full items-center rounded-[6px] px-1.5 py-0.5 text-[11.5px] font-medium [overflow-wrap:anywhere]", CHIP[tone])}>{children}</span>;
}

const BranchIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="mt-0.5 size-4 flex-none text-muted-foreground">
    <circle cx="4.5" cy="3.5" r="1.5" />
    <circle cx="4.5" cy="12.5" r="1.5" />
    <circle cx="11.5" cy="5" r="1.5" />
    <path d="M4.5 5v6M11.5 6.5c0 3-7 2-7 4.5" />
  </svg>
);
const TerminalIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 size-4 flex-none text-muted-foreground">
    <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2" />
    <path d="M4.5 6.25 6.5 8l-2 1.75M8.5 10h3" />
  </svg>
);
const Lock = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mr-1 size-3">
    <rect x="3.25" y="7" width="9.5" height="6.75" rx="1.5" />
    <path d="M5.5 7V5.25a2.5 2.5 0 0 1 5 0V7" />
  </svg>
);

/** The card both readbacks share: header, body, polite status, footer. */
function Shell({ icon, title, titleId, mono, badge, children, status, footer, className, slot, state }: { icon: ReactNode; title: ReactNode; titleId: string; mono?: boolean; badge?: ReactNode; children: ReactNode; status: string; footer: ReactNode; className?: string; slot: string; state: string }) {
  return (
    <section data-slot={slot} data-state={state} aria-labelledby={titleId} className={cn("w-full max-w-xl min-w-0 overflow-hidden rounded-xl border border-border bg-card text-[13.5px] text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <MotionStyle />
      <header className="flex items-start gap-2.5 border-b border-border px-4 py-3">
        {icon}
        <h3 id={titleId} className={cn("min-w-0 flex-1 leading-snug font-medium [overflow-wrap:anywhere]", mono && "font-mono text-[13px]")}>
          {title}
        </h3>
        {badge}
      </header>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3.5 px-4 py-3.5">{children}</div>
      <span role="status" className="sr-only">
        {status}
      </span>
      <footer className="flex flex-wrap justify-end gap-2 border-t border-border bg-[color-mix(in_srgb,var(--muted)_35%,transparent)] px-4 py-3">{footer}</footer>
    </section>
  );
}

/** The consequence in one sentence, with chips under it. */
function Verdict({ tone, children, chips }: { tone: Tone; children: ReactNode; chips?: ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <Glyph tone={tone} />
      <div className="grid min-w-0 gap-2">
        <p className={cn("text-[14px] leading-snug font-semibold text-balance", INK[tone])}>{children}</p>
        {chips && <div className="flex flex-wrap gap-1.5">{chips}</div>}
      </div>
    </div>
  );
}

/** A titled list that shows `max` rows and expands with one toggle (it never unmounts, so focus stays on it). */
function Section({ heading, rows, max, moreLabel, lessLabel }: { heading: string; rows: ReactNode[]; max: number; moreLabel: string; lessLabel: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!rows.length) return null;
  const folds = rows.length > max + 1;
  const shown = open || !folds ? rows : rows.slice(0, max);
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5">
      <h4 id={id} className="text-[12px] font-medium text-muted-foreground">
        {heading} <span className="tabular-nums">({rows.length.toLocaleString("en-US")})</span>
      </h4>
      <ul aria-labelledby={id} className="divide-y divide-border overflow-hidden rounded-[10px] border border-border text-[12.5px]">
        {shown}
      </ul>
      {folds && (
        <Button variant="quiet" size="sm" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="justify-self-start">
          {open ? lessLabel : fill(moreLabel, { hidden: (rows.length - max).toLocaleString("en-US") })}
        </Button>
      )}
    </div>
  );
}

function CopyCommand({ command, copyLabel, copiedLabel, onCopied }: { command: string; copyLabel: string; copiedLabel: string; onCopied: () => void }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(t);
  }, [copied]);
  return (
    <div className="flex items-start gap-2 rounded-[9px] bg-[color-mix(in_srgb,var(--muted)_70%,transparent)] py-1.5 pr-1.5 pl-3">
      <code className="min-w-0 flex-1 py-1 font-mono text-[12px] leading-relaxed [overflow-wrap:anywhere]">{command}</code>
      <button
        type="button"
        aria-label={copied ? copiedLabel : copyLabel}
        title={copyLabel}
        onClick={() =>
          void writeClipboard(command).then(
            () => {
              setCopied(true);
              onCopied();
            },
            () => {},
          )
        }
        className={cn("grid size-7 flex-none cursor-pointer place-items-center rounded-[7px] text-muted-foreground transition-colors duration-(--su-dur-fast) hover:bg-card hover:text-foreground pointer-coarse:size-9", focusRing)}
      >
        {copied ? (
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-su-m="draw" className="size-3.5">
            <path className="su-m-stroke" pathLength={1} d="M3.5 8.5 6.5 11.5 12.5 5" />
          </svg>
        ) : (
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
            <rect x="5.25" y="5.25" width="8.5" height="8.5" rx="1.75" />
            <path d="M10.75 5.25V3.75a1.5 1.5 0 0 0-1.5-1.5h-5a1.5 1.5 0 0 0-1.5 1.5v5a1.5 1.5 0 0 0 1.5 1.5h1.5" />
          </svg>
        )}
      </button>
    </div>
  );
}

/** Wall-clock time read after mount, so relative ages never differ between server and client. */
function useNow() {
  const [now, setNow] = useState<number>();
  useEffect(() => {
    const t = window.setTimeout(() => setNow(Date.now()), 0);
    return () => window.clearTimeout(t);
  }, []);
  return now;
}

/* ── Force push ── */

/** Every visible string. `{branch}`, `{remote}`, `{count}`, `{people}`, `{sha}`, `{typed}`, `{hidden}` are filled in. */
export const FORCE_PUSH_MESSAGES = {
  title: "Force push to {remote}/{branch}",
  protectedBadge: "Protected",
  none: "Nothing on {remote}/{branch} is lost. Your rewritten commits replace the old ones.",
  own: "Drops {count} of your own commits from {remote}/{branch}. They are not in what you are pushing.",
  others: "Drops {count} commits from {remote}/{branch}, including work by {people}. They lose it too.",
  protectedNote: "{branch} is protected. Force pushes are normally blocked here; this only goes through if you can bypass the rule.",
  listHeading: "Commits that will be dropped",
  notYours: "Not yours",
  notOnlyYours: "Not only yours",
  coAuthored: "with {people}",
  unreachable: "Once overwritten, these commits live only in other clones and the server’s reflog until garbage collection.",
  lease: "Only if {remote}/{branch} is still at {sha}",
  leaseNoSha: "Only if {remote}/{branch} has not moved since your last fetch",
  leaseHint: "With the lease, the push fails instead of overwriting anything pushed after you looked.",
  leaseHintNoSha: "It also fails if a background fetch pulled in commits you have not seen (Git 2.30+).",
  noLease: "Without the lease, anything pushed after you looked is lost too.",
  copy: "Copy command",
  copied: "Copied",
  copiedStatus: "Command copied.",
  typeLabel: "Type {branch} to confirm",
  typeOther: "That is {typed}. You are pushing to {branch}.",
  moved: "{remote}/{branch} moved to {sha} while this was open. Check the list again.",
  matched: "Branch name matches. Force push is unlocked.",
  locked: "Type the branch name first.",
  showMore: "Show {hidden} more",
  showLess: "Show fewer",
  cancel: "Cancel",
  confirm: "Force push",
  confirmLease: "Force push with lease",
  pending: "Pushing…",
  lostChip: "{count} dropped from {remote}",
  peopleChip: "Also hits {people}",
};
export type ForcePushMessages = typeof FORCE_PUSH_MESSAGES;

export interface ForcePushReadbackProps extends ForcePushInput {
  /** Other branch names; typing one of them is called out instead of silently not matching. */
  otherBranches?: string[];
  /** Start with the lease on. Default true. */
  defaultLease?: boolean;
  /** Runs the push with the exact command. A promise shows Pushing… and ignores repeat presses. */
  onConfirm?: (push: { command: string; lease: boolean }) => unknown;
  /** Shows Cancel. */
  onCancel?: () => void;
  /** Commits listed before "Show more". Default 6. */
  maxCommits?: number;
  /** Locale for ages and the people list. Default "en-US", so the server and the browser agree. */
  locale?: string;
  messages?: Partial<ForcePushMessages>;
  className?: string;
}

export function ForcePushReadback({ branch, remote = "origin", remoteSha, lost, me, protectedBranches, otherBranches = [], defaultLease = true, onConfirm, onCancel, maxCommits = 6, locale = "en-US", messages, className }: ForcePushReadbackProps) {
  const t = { ...FORCE_PUSH_MESSAGES, ...messages };
  const review = useMemo(() => reviewForcePush({ branch, lost, me, protectedBranches }), [branch, lost, me, protectedBranches]);
  const [lease, setLease] = useState(defaultLease);
  const [typed, setTyped] = useState("");
  const [pending, setPending] = useState(false);
  const [seenSha, setSeenSha] = useState(remoteSha);
  const [movedTo, setMovedTo] = useState("");
  const [status, setStatus] = useState("");
  const typeRef = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const now = useNow();
  const id = useId();

  // The remote moved while open: what was typed was a yes to a different list.
  if (remoteSha !== seenSha) {
    setSeenSha(remoteSha);
    setTyped("");
    setMovedTo(remoteSha ?? "");
  }

  const matched = typedBranchMatches(typed, branch, remote);
  const people = new Intl.ListFormat(locale, { type: "conjunction" }).format(review.people);
  const values = { branch, remote, count: review.lost.length, people, sha: short(movedTo || remoteSha), typed: typed.trim() };
  const command = leaseCommand({ branch, remote, remoteSha, lease });
  const otherTyped = !matched && typed.trim() ? otherBranches.find((b) => b !== branch && typedBranchMatches(typed, b, remote)) : undefined;
  const locked = review.requireTyping && !matched;
  const danger = review.level === "others" || review.isProtected;
  const tone: Tone = danger ? "danger" : review.level === "own" ? "warning" : "safe";
  const theirs = new Map(review.others.map((o) => [o.commit, o.people]));
  // Other people's commits first, so a long list never hides the ones that matter.
  const ordered = [...review.others.map((o) => o.commit), ...review.lost.filter((c) => !theirs.has(c))];

  const confirm = async () => {
    if (locked) {
      setStatus(t.locked);
      typeRef.current?.focus();
      return;
    }
    if (busy.current || !onConfirm) return;
    busy.current = true;
    setPending(true);
    try {
      await onConfirm({ command, lease });
    } catch {
      // The caller reports push failures; the button becomes usable again.
    } finally {
      busy.current = false;
      setPending(false);
    }
  };

  return (
    <Shell
      slot="force-push-readback"
      state={pending ? "pending" : locked ? "locked" : "ready"}
      icon={<BranchIcon />}
      title={fill(t.title, values)}
      titleId={`${id}-title`}
      className={className}
      status={status}
      badge={
        review.isProtected ? (
          <span className="inline-flex flex-none items-center rounded-[6px] bg-red-500/10 px-1.5 py-0.5 text-[11.5px] font-medium text-red-700 dark:bg-red-400/12 dark:text-red-300">
            <Lock />
            {t.protectedBadge}
          </span>
        ) : undefined
      }
      footer={
        <>
          {onCancel && (
            <Button variant="secondary" disabled={pending} onClick={onCancel}>
              {t.cancel}
            </Button>
          )}
          {onConfirm && (
            <Button variant={danger ? "destructive" : "primary"} loading={pending} aria-disabled={locked || undefined} aria-describedby={`${id}-title`} onClick={() => void confirm()} className={cn(locked && "opacity-55")}>
              {pending ? t.pending : lease ? t.confirmLease : t.confirm}
            </Button>
          )}
        </>
      }
    >
      <Verdict
        tone={tone}
        chips={
          review.lost.length > 0 ? (
            <>
              <Chip tone={danger ? "danger" : "warning"}>{fill(t.lostChip, values)}</Chip>
              {review.others.length > 0 && people && <Chip tone="danger">{fill(t.peopleChip, values)}</Chip>}
            </>
          ) : undefined
        }
      >
        {fill(t[review.level], values)}
      </Verdict>
      {review.isProtected && <p className={cn("text-[12.5px] leading-snug", INK.warning)}>{fill(t.protectedNote, values)}</p>}
      {movedTo && (
        <p role="alert" className={cn("rounded-[9px] bg-amber-500/[0.08] px-3 py-2 text-[12.5px] leading-snug dark:bg-amber-400/[0.08]", INK.warning)}>
          {fill(t.moved, values)}
        </p>
      )}

      <Section
        heading={t.listHeading}
        max={maxCommits}
        moreLabel={t.showMore}
        lessLabel={t.showLess}
        rows={ordered.map((c) => {
          const by = theirs.get(c);
          // Your commit with someone else as co-author: the risk is theirs, so mark them, not you.
          const authorAtRisk = !!by?.includes(c.author.name);
          const coauthors = by?.filter((p) => p !== c.author.name) ?? [];
          const age = now === undefined ? "" : commitAge(c.date, now, locale);
          return (
            <li key={c.sha} className={cn("grid gap-0.5 px-3 py-2", by && "bg-red-500/[0.04] dark:bg-red-400/[0.05]")}>
              <div className="flex min-w-0 items-baseline gap-2">
                <code className="flex-none font-mono text-[11.5px] text-muted-foreground">{short(c.sha)}</code>
                <span className="min-w-0 flex-1 truncate line-through decoration-red-500/45" title={String(c.message ?? "")}>
                  {String(c.message ?? "").split(/\r?\n/)[0]}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted-foreground">
                <span className={cn(authorAtRisk && cn("font-medium", INK.danger))}>{c.author.name}</span>
                {coauthors.length > 0 && <span className={cn("font-medium", INK.danger)}>{fill(t.coAuthored, { people: coauthors.join(", ") })}</span>}
                {age && <span>{age}</span>}
                {by && <Chip tone="danger">{authorAtRisk ? t.notYours : t.notOnlyYours}</Chip>}
              </div>
            </li>
          );
        })}
      />
      {review.lost.length > 0 && <p className="text-[12px] leading-snug text-muted-foreground">{t.unreachable}</p>}

      <div className="grid gap-2">
        <Checkbox
          checked={lease}
          onChange={(e) => setLease(e.target.checked)}
          label={fill(isFullSha(remoteSha) ? t.lease : t.leaseNoSha, values)}
          description={lease ? (isFullSha(remoteSha) ? t.leaseHint : `${t.leaseHint} ${t.leaseHintNoSha}`) : <span className={INK.warning}>{t.noLease}</span>}
        />
        <CopyCommand command={command} copyLabel={t.copy} copiedLabel={t.copied} onCopied={() => setStatus(t.copiedStatus)} />
      </div>

      {review.requireTyping && (
        <div className="grid gap-1.5">
          <label htmlFor={`${id}-type`} className="text-[13px] font-medium [overflow-wrap:anywhere]">
            {fill(t.typeLabel, values)}
          </label>
          <input
            ref={typeRef}
            id={`${id}-type`}
            value={typed}
            onChange={(e) => {
              const next = e.target.value;
              setTyped(next);
              setMovedTo("");
              const ok = typedBranchMatches(next, branch, remote);
              if (ok !== matched) setStatus(ok ? t.matched : "");
            }}
            onKeyDown={(e) => e.key === "Enter" && void confirm()}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder={branch}
            aria-invalid={otherTyped ? true : undefined}
            aria-describedby={otherTyped ? `${id}-other` : undefined}
            className={cn(fieldClass, "h-8 px-3 font-mono placeholder:text-muted-foreground/60 pointer-coarse:h-10")}
          />
          {otherTyped && (
            <p id={`${id}-other`} className="text-[12px] text-red-600 dark:text-red-400">
              {fill(t.typeOther, { ...values, typed: otherTyped })}
            </p>
          )}
        </div>
      )}
    </Shell>
  );
}

/* ── Discard (reset --hard, clean, checkout/restore, stash drop) ── */

/** Every visible string. `{files}`, `{commits}`, `{unpushed}`, `{stashes}`, `{lines}`, `{count}`, `{list}`, `{hidden}`, `{sha}`, `{ref}` are filled in. */
export const DISCARD_MESSAGES = {
  summaryFiles: "Deletes uncommitted work in {files}.",
  linesSuffix: " ({lines} lines)",
  summaryCommits: "Moves the branch back past {commits}.",
  summaryUnpushed: "Not pushed anywhere yet: {unpushed}.",
  allOfThem: "all of them",
  summaryStash: "Deletes {stashes} for good.",
  summaryCommitsUnknown: "Moves the branch to {target}, past commits that are not listed here.",
  summaryStashUnknown: "Deletes {ref} for good (the stash list was not passed, so it is not shown).",
  summaryStashClearUnknown: "Deletes every stash entry for good (the stash list was not passed, so they are not shown).",
  nothing: "Nothing is lost. There are no changes this command would touch.",
  nothingFirst: "The first command loses nothing here, but the rest of the line is not read back.",
  chained: "This line runs more than one command. Only the first is read back, so read the rest yourself before running it.",
  elsewhere: "-C, --git-dir or --work-tree points git at another repository. This readback describes the status you passed, which may not be that repository.",
  unknown: "This is not reset --hard, clean, checkout or restore of paths, checkout -f or stash drop, so there is nothing to read back.",
  "needs-force": "Git refuses this without -f (unless clean.requireForce is off). This is what -f would delete:",
  "dry-run": "-n only lists files, so nothing is deleted. This is what it would delete without -n:",
  "unstage-only": "--staged only unstages. Your changes stay in the files, so nothing is lost.",
  missingStash: "There is no {ref}. Check git stash list: the numbers shift every time a stash is dropped.",
  filesHeading: "Uncommitted changes, gone for good",
  untrackedHeading: "Files git does not track",
  ignoredHeading: "Ignored files (-x)",
  commitsHeading: "Commits the branch moves past",
  stashHeading: "Stash entries",
  modified: "edited",
  staged: "staged",
  new: "new, staged",
  conflict: "conflict",
  precious: "hard to get back",
  rebuildable: "{count} you can rebuild: {list}",
  notPushed: "not pushed",
  commitsRecover: "Commits stay in the reflog for a while: git reset --hard HEAD@{1} undoes the move. Uncommitted changes have no such copy.",
  detached: "You are not on a branch (detached HEAD), so no branch keeps these commits. Run git branch keep-work first to keep them.",
  stashRecover: "Copy this id first; git stash apply {sha} brings it back until garbage collection.",
  keptUntracked: "Untracked files stay ({count}): only git clean deletes those.",
  keptIgnored: "Ignored files stay ({count}): add -x to clean them too.",
  keptStaged: "Staged changes stay ({count}): only the unstaged edits are thrown away.",
  keptDirs: "Untracked folders stay ({count}): add -d to delete folders.",
  keptExcluded: "Files matching -e stay ({count}).",
  keptSubmodules: "Submodule work stays ({count}): git only touches it with --recurse-submodules.",
  showMore: "Show {hidden} more",
  showLess: "Show fewer",
  stashFirst: "Stash first",
  stashing: "Stashing…",
  stashed: "Saved to the stash. Your uncommitted changes are safe.",
  cancel: "Cancel",
  run: "Run",
  discard: "Discard and run",
  running: "Running…",
  chipFiles: "Uncommitted: {files}",
  chipCommits: "Branch moves past {commits}",
  chipUnpushed: "Not pushed: {unpushed}",
  chipStash: "Stash: {stashes}",
};
export type DiscardMessages = typeof DISCARD_MESSAGES;

export interface DiscardReadbackProps {
  /** The command about to run, e.g. `git reset --hard origin/main`, `git clean -fdx`, `git checkout -- .`, `git stash drop`. */
  command: string;
  /** Output of `git status --porcelain=v2 --branch --ignored` (v1 and -z work too; --ignored matters for clean -x). */
  status: string;
  /** Output of `git diff HEAD --numstat`, for +/- line counts. */
  numstat?: string;
  /** For reset --hard to another commit: `git log --oneline <target>..HEAD` (or parsed commits), newest first. */
  commits?: string | Commit[];
  /** The exact unpushed commits (`git rev-list @{u}..HEAD` or SHAs). Without it the newest `ahead` commits are marked. */
  unpushed?: string | string[];
  /** For stash drop/clear: the stash list, newest first. */
  stashes?: StashEntry[];
  /** Shows "Stash first"; receives the stash command that keeps everything at risk. A promise shows Stashing…. */
  onStash?: (command: string) => unknown;
  /** Runs the command. A promise shows Running… and ignores repeat presses. */
  onConfirm?: (command: string) => unknown;
  /** Shows Cancel. */
  onCancel?: () => void;
  /** Rows per section before "Show more". Default 6. */
  maxRows?: number;
  messages?: Partial<DiscardMessages>;
  className?: string;
}

export function DiscardReadback({ command, status, numstat, commits, unpushed, stashes, onStash, onConfirm, onCancel, maxRows = 6, messages, className }: DiscardReadbackProps) {
  const t = { ...DISCARD_MESSAGES, ...messages };
  const report = useMemo(() => whatWillBeLost({ command, status, numstat, commits, stashes, unpushed }), [command, status, numstat, commits, stashes, unpushed]);
  const [pending, setPending] = useState<"" | "stash" | "run">("");
  const [stashedFor, setStashedFor] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const runRef = useRef<HTMLButtonElement>(null);
  const busy = useRef(false);
  const id = useId();
  // A stash only describes the repo it was made in: new status or a new command forgets it.
  const repoKey = `${command}\u0000${status}`;
  const stashed = stashedFor === repoKey;

  const cmd = report.command;
  const tracked = report.files.filter((f) => f.reason !== "untracked" && f.reason !== "ignored");
  const untracked = report.files.filter((f) => f.reason === "untracked");
  const ignored = report.files.filter((f) => f.reason === "ignored" && !f.rebuildable);
  const rebuildable = report.files.filter((f) => f.rebuildable);
  const lines = tracked.reduce((sum, f) => sum + (f.added ?? 0) + (f.removed ?? 0), 0);
  const unlisted = report.commitsUnknown || (report.stashesUnknown && !!cmd && (cmd.op === "stash-drop" || cmd.op === "stash-clear"));
  const atRisk = !report.harmless && (report.files.length > 0 || report.commits.length > 0 || report.stashes.length > 0 || unlisted);
  // A chain or another repository: what is read back is not the whole story, so never say it is safe.
  const partial = !!cmd && (!!cmd.chained || !!cmd.elsewhere);
  const stashCmd = stashFirstCommand(cmd);
  const canStash = !!onStash && !!stashCmd && atRisk && report.files.length > 0 && !stashed;
  const stillAtRisk = report.commits.length > 0 || report.stashes.length > 0 || unlisted;
  const destructive = atRisk && (!stashed || stillAtRisk);
  const filesAtRisk = report.files.length > 0 && !stashed;

  const summary = [
    filesAtRisk && fill(t.summaryFiles, { files: plural(report.files.length, "file", "files") + (lines > 0 ? fill(t.linesSuffix, { lines: lines.toLocaleString("en-US") }) : "") }),
    report.commits.length > 0 && fill(t.summaryCommits, { commits: plural(report.commits.length, "commit", "commits") }),
    report.commitsUnknown && !report.commits.length && fill(t.summaryCommitsUnknown, { target: cmd?.target ?? "" }),
    unlisted && !report.commitsUnknown && fill(cmd?.op === "stash-clear" ? t.summaryStashClearUnknown : t.summaryStashUnknown, { ref: cmd?.stashRef ?? "" }),
    report.unpushed > 0 && fill(t.summaryUnpushed, { unpushed: report.unpushed === report.commits.length ? t.allOfThem : report.unpushed }),
    report.stashes.length > 0 && fill(t.summaryStash, { stashes: plural(report.stashes.length, "stash entry", "stash entries") }),
  ]
    .filter(Boolean)
    .join(" ");

  const act = async (kind: "stash" | "run") => {
    const fn = kind === "stash" ? onStash : onConfirm;
    if (!fn || busy.current) return;
    busy.current = true;
    setPending(kind);
    const key = repoKey;
    try {
      await fn(kind === "stash" ? stashCmd : String(command).trim());
      if (kind === "stash") {
        setStashedFor(key);
        setAnnounce(t.stashed);
        // Stash first goes away: Run takes the focus.
        runRef.current?.focus();
      }
    } catch {
      // The caller reports git failures; the buttons become usable again.
    } finally {
      busy.current = false;
      setPending("");
    }
  };

  const fileRow = (f: LostFile) => (
    <li key={f.reason + f.path} data-reason={f.reason} className={cn("flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 px-3 py-1.5", f.precious && "bg-amber-500/[0.06] dark:bg-amber-400/[0.06]")}>
      <span className="min-w-0 flex-1 basis-44 font-mono text-[12px] [overflow-wrap:anywhere]">{f.path}</span>
      {f.precious && <Chip tone="warning">{t.precious}</Chip>}
      {f.reason !== "untracked" && f.reason !== "ignored" && <span className="text-[12px] text-muted-foreground">{t[f.reason]}</span>}
      {(f.added !== null || f.removed !== null) && (
        <span className="font-mono text-[12px] tabular-nums">
          <span className="text-emerald-700 dark:text-emerald-400">+{f.added ?? 0}</span> <span className="text-red-700 dark:text-red-400">−{f.removed ?? 0}</span>
        </span>
      )}
    </li>
  );

  const kept = partial ? [] : [
    report.kept.untracked > 0 && cmd?.op !== "clean" && fill(t.keptUntracked, { count: report.kept.untracked }),
    report.kept.ignored > 0 && cmd?.op === "clean" && fill(t.keptIgnored, { count: report.kept.ignored }),
    report.kept.staged > 0 && !report.harmless && fill(t.keptStaged, { count: report.kept.staged }),
    report.kept.dirs > 0 && fill(t.keptDirs, { count: report.kept.dirs }),
    report.kept.excluded > 0 && fill(t.keptExcluded, { count: report.kept.excluded }),
    report.kept.submodules > 0 && fill(t.keptSubmodules, { count: report.kept.submodules }),
  ].filter(Boolean) as string[];
  const tone: Tone = !cmd ? "neutral" : destructive && !report.harmless ? "danger" : report.missingStash || partial ? "warning" : report.harmless ? "neutral" : "safe";
  const headline = !cmd ? t.unknown : report.missingStash ? fill(t.missingStash, { ref: cmd.stashRef }) : report.harmless ? t[report.harmless] : atRisk && summary ? summary : partial ? t.nothingFirst : t.nothing;

  return (
    <Shell
      slot="discard-readback"
      state={stashed ? "stashed" : atRisk ? "at-risk" : "safe"}
      icon={<TerminalIcon />}
      title={String(command ?? "").trim()}
      titleId={`${id}-title`}
      mono
      className={className}
      status={announce}
      footer={
        <>
          {onCancel && (
            <Button variant="secondary" disabled={!!pending} onClick={onCancel}>
              {t.cancel}
            </Button>
          )}
          {canStash && (
            <Button variant="primary" loading={pending === "stash"} aria-disabled={pending === "run" || undefined} title={stashCmd} onClick={() => void act("stash")}>
              {pending === "stash" ? t.stashing : t.stashFirst}
            </Button>
          )}
          {onConfirm && cmd && (
            <Button
              ref={runRef}
              variant={destructive ? "destructive" : canStash ? "secondary" : "primary"}
              loading={pending === "run"}
              aria-disabled={pending === "stash" || undefined}
              aria-describedby={`${id}-title`}
              onClick={() => void act("run")}
            >
              {pending === "run" ? t.running : destructive ? t.discard : t.run}
            </Button>
          )}
        </>
      }
    >
      {stashed && (
        <p data-su-m="arrive" className={cn("flex items-start gap-2 text-[12.5px] leading-snug font-medium", INK.safe)}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 size-3.5 flex-none">
            <path d="M3.5 8.5 6.5 11.5 12.5 5" />
          </svg>
          {t.stashed}
        </p>
      )}
      {partial && (
        <div className={cn("grid gap-1 rounded-[9px] bg-amber-500/[0.08] px-3 py-2 text-[12.5px] leading-snug dark:bg-amber-400/[0.08]", INK.warning)}>
          {cmd?.chained && <p>{t.chained}</p>}
          {cmd?.elsewhere && <p>{t.elsewhere}</p>}
        </div>
      )}
      <Verdict
        tone={tone}
        chips={
          destructive ? (
            <>
              {filesAtRisk && <Chip tone="danger">{fill(t.chipFiles, { files: plural(report.files.length, "file", "files") })}</Chip>}
              {report.commits.length > 0 && <Chip tone="warning">{fill(t.chipCommits, { commits: plural(report.commits.length, "commit", "commits") })}</Chip>}
              {report.unpushed > 0 && <Chip tone="danger">{fill(t.chipUnpushed, { unpushed: report.unpushed })}</Chip>}
              {report.stashes.length > 0 && <Chip tone="danger">{fill(t.chipStash, { stashes: report.stashes.length })}</Chip>}
            </>
          ) : undefined
        }
      >
        {headline}
      </Verdict>

      {!stashed && <Section heading={t.filesHeading} rows={tracked.map(fileRow)} max={maxRows} moreLabel={t.showMore} lessLabel={t.showLess} />}
      <Section heading={t.untrackedHeading} rows={untracked.map(fileRow)} max={maxRows} moreLabel={t.showMore} lessLabel={t.showLess} />
      <Section
        heading={t.ignoredHeading}
        max={maxRows}
        moreLabel={t.showMore}
        lessLabel={t.showLess}
        rows={[
          ...ignored.map(fileRow),
          ...(rebuildable.length
            ? [
                <li key="rebuild" className="px-3 py-1.5 text-[12px] text-muted-foreground [overflow-wrap:anywhere]">
                  {fill(t.rebuildable, { count: rebuildable.length, list: rebuildable.map((f) => f.path).join(", ") })}
                </li>,
              ]
            : []),
        ]}
      />
      <Section
        heading={t.commitsHeading}
        max={maxRows}
        moreLabel={t.showMore}
        lessLabel={t.showLess}
        rows={report.commits.map((c, i) => (
          <li key={c.sha + i} className="flex min-w-0 items-baseline gap-2 px-3 py-1.5">
            <code className="flex-none font-mono text-[11.5px] text-muted-foreground">{short(c.sha)}</code>
            <span className="min-w-0 flex-1 truncate" title={c.subject}>
              {c.subject}
            </span>
            {report.unpushedShas.includes(c.sha) && <Chip tone="danger">{t.notPushed}</Chip>}
          </li>
        ))}
      />
      {report.commits.length > 0 && report.detached && <p className={cn("text-[12.5px] leading-snug", INK.danger)}>{t.detached}</p>}
      {report.commits.length > 0 && <p className="text-[12px] leading-snug text-muted-foreground">{t.commitsRecover}</p>}
      <Section
        heading={t.stashHeading}
        max={maxRows}
        moreLabel={t.showMore}
        lessLabel={t.showLess}
        rows={report.stashes.map((s) => {
          const added = s.files?.reduce((n, f) => n + (f.added ?? 0), 0) ?? 0;
          const removed = s.files?.reduce((n, f) => n + (f.removed ?? 0), 0) ?? 0;
          return (
            <li key={s.ref} className="grid gap-0.5 px-3 py-1.5">
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                <code className="flex-none font-mono text-[11.5px] text-muted-foreground">{s.ref}</code>
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{s.message}</span>
                {s.files && (
                  <span className="flex-none font-mono text-[12px] tabular-nums">
                    {plural(s.files.length, "file", "files")} <span className="text-emerald-700 dark:text-emerald-400">+{added}</span> <span className="text-red-700 dark:text-red-400">−{removed}</span>
                  </span>
                )}
              </div>
              {s.sha && <span className="text-[12px] text-muted-foreground [overflow-wrap:anywhere]">{fill(t.stashRecover, { sha: s.sha })}</span>}
            </li>
          );
        })}
      />

      {kept.length > 0 && (
        <ul className="grid gap-1">
          {kept.map((k) => (
            <li key={k} className={cn("flex items-start gap-2 text-[12.5px] leading-snug", INK.safe)}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 size-3.5 flex-none">
                <path d="M3.5 8.5 6.5 11.5 12.5 5" />
              </svg>
              {k}
            </li>
          ))}
        </ul>
      )}
    </Shell>
  );
}
