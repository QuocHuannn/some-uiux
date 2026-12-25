/** @registry part-of="git-readback" */
/**
 * Pure helpers for ForcePushReadback: which commits a force push drops and whose they are, whether to ask for the branch
 * name, the --force-with-lease command pinned to the tip that was shown, and relative commit ages.
 *
 * Changes from the source: no host-specific email rewriting (pass every address you commit under in `me.emails`).
 */

/** A commit on the remote branch that is not in the history about to be pushed. */
export interface RemoteCommit {
  /** Full or short SHA. */
  sha: string;
  /** Full commit message; the UI shows the first line. */
  message: string;
  author: { name: string; email?: string };
  /** ISO string, epoch ms or Date. */
  date?: string | number | Date;
}

/** Who "you" are, so commits split into yours and other people's. Compared case-insensitively. */
export interface PushIdentity {
  names?: string[];
  emails?: string[];
}

export interface ForcePushInput {
  /** The remote branch that will be overwritten. */
  branch: string;
  /** Default "origin". */
  remote?: string;
  /** The SHA the remote branch points at now. A full SHA lets the lease pin to it. */
  remoteSha?: string;
  /** Commits that stop being reachable from the branch, newest first (`git log HEAD..origin/<branch>`). */
  lost: RemoteCommit[];
  /** You. Without it every lost commit counts as someone else's, since nothing proves otherwise. */
  me?: PushIdentity;
  /** Protected branch names or patterns ("main", "release/*"). */
  protectedBranches?: string[];
}

export interface ForcePushReview {
  lost: RemoteCommit[];
  /** Lost commits by someone else, or yours with someone else as Co-authored-by. */
  others: { commit: RemoteCommit; people: string[] }[];
  /** Distinct other people whose work is lost. */
  people: string[];
  isProtected: boolean;
  /** Ask for the branch name to be typed. */
  requireTyping: boolean;
  level: "none" | "own" | "others";
}

/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/force-push-confirm/force-push.ts @51b9077. */

/** Branch-rule pattern match: `*` stays inside one path segment, `**` crosses them, `?` is one character. */
export function matchBranch(pattern: string, branch: string): boolean {
  const source = pattern
    .trim()
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*/g, "\u0000")
    .replace(/\*/g, "[^/]*")
    .replace(/\?/g, "[^/]")
    .replace(/\u0000/g, ".*");
  try {
    return new RegExp(`^${source}$`).test(branch.trim());
  } catch {
    return false;
  }
}

const coAuthors = (message: string) => [...message.matchAll(/^co-authored-by:\s*(.+?)\s*(?:<([^>]*)>)?\s*$/gim)].map((m) => ({ name: m[1] ?? "", email: m[2] }));
const norm = (s: string) => s.trim().toLowerCase();

/** Splits the commits a force push would drop into yours and other people's, and decides whether to ask for the branch name. */
export function reviewForcePush({ branch, lost, me, protectedBranches = [] }: ForcePushInput): ForcePushReview {
  const commits = (Array.isArray(lost) ? lost : []).filter((c): c is RemoteCommit => !!c && typeof c.sha === "string" && typeof c.author?.name === "string");
  const names = new Set((me?.names ?? []).map(norm).filter(Boolean));
  const emails = new Set((me?.emails ?? []).map(norm).filter(Boolean));
  const known = names.size + emails.size > 0;
  const isMe = (p: { name: string; email?: string }) => (p.email ? emails.has(norm(p.email)) : false) || names.has(norm(p.name));

  const others: ForcePushReview["others"] = [];
  for (const commit of commits) {
    const people = [commit.author, ...coAuthors(String(commit.message ?? ""))].filter((p) => !known || !isMe(p)).map((p) => p.name.trim() || p.email || "someone");
    if (people.length) others.push({ commit, people: [...new Set(people)] });
  }
  const people = [...new Set(others.flatMap((o) => o.people))];
  const isProtected = protectedBranches.some((p) => typeof p === "string" && matchBranch(p, String(branch ?? "")));
  const level = !commits.length ? "none" : others.length ? "others" : "own";
  return { lost: commits, others, people, isProtected, requireTyping: level === "others" || isProtected, level };
}

/** A full 40- or 64-character object name. Git can only check an abbreviated one it has locally. */
export const isFullSha = (sha?: string): boolean => !!sha && /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(sha.trim());

/**
 * The command to run instead of a bare --force. With the full tip SHA that was shown, the lease is pinned to it
 * (`--force-with-lease=<branch>:<sha>`), so the push fails if anyone pushed after you looked. Without a full SHA it uses
 * `--force-with-lease --force-if-includes` (Git 2.30+), which also refuses when a background fetch moved the
 * remote-tracking ref past what you have seen. The explicit refspec keeps the push to this one branch.
 */
export function leaseCommand({ branch, remote = "origin", remoteSha, lease = true }: { branch: string; remote?: string; remoteSha?: string; lease?: boolean }): string {
  const quote = (s: string) => (/^[\w./:@-]+$/.test(s) ? s : `'${s.replace(/'/g, "'\\''")}'`);
  if (!lease) return `git push --force ${quote(remote)} ${quote(branch)}`;
  const flag = remoteSha && isFullSha(remoteSha) ? `--force-with-lease=${quote(`${branch}:${remoteSha.trim()}`)}` : "--force-with-lease --force-if-includes";
  return `git push ${flag} ${quote(remote)} ${quote(branch)}`;
}

/** "3 hours ago", in English unless `locale` says otherwise; empty for missing or invalid dates. */
export function commitAge(date: RemoteCommit["date"], now: number, locale = "en-US"): string {
  if (date === undefined || date === null || !Number.isFinite(now)) return "";
  const time = new Date(date).getTime();
  if (!Number.isFinite(time)) return "";
  const seconds = Math.round((time - now) / 1000);
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  for (const [unit, size] of steps) if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  return rtf.format(0, "minute");
}

/** Accepts "feature/x", " feature/x ", "origin/feature/x" and "refs/heads/feature/x" for branch feature/x. */
export function typedBranchMatches(typed: string, branch: string, remote = "origin"): boolean {
  const t = typed.trim();
  return !!t && (t === branch || t === `${remote}/${branch}` || t === `refs/heads/${branch}`);
}
