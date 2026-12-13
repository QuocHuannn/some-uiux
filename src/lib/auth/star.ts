import { STAR_REPO } from "./config";

/** Per-browser memory of the star prompt (localStorage). */
interface StarMemory {
  lastShownAt?: number;
  dismissals: number;
  clicked?: boolean;
}

const KEY = "su-star-prompt";
const COUNT_KEY = "su-star-count";
const DAY = 86_400_000;
/** A prompt left unanswered waits a day before it can show again; after one "Maybe later", a week. */
const QUIET_UNANSWERED = DAY;
const QUIET_AFTER_DISMISS = 7 * DAY;
const COUNT_TTL = 6 * 60 * 60 * 1000;

function read(): StarMemory {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<StarMemory> | null;
    return { dismissals: Number(v?.dismissals) || 0, lastShownAt: Number(v?.lastShownAt) || undefined, clicked: !!v?.clicked };
  } catch {
    return { dismissals: 0 };
  }
}

function write(m: StarMemory) {
  try {
    localStorage.setItem(KEY, JSON.stringify(m));
  } catch {
    /* storage blocked: the prompt may show again, which is harmless */
  }
}

/** Whether a copy now should bring up the prompt: never after a click or two dismissals, and not too often. */
export function starPromptDue(now = Date.now()): boolean {
  const m = read();
  if (m.clicked || m.dismissals >= 2) return false;
  if (m.lastShownAt === undefined) return true;
  return now - m.lastShownAt >= (m.dismissals ? QUIET_AFTER_DISMISS : QUIET_UNANSWERED);
}

export function noteStarShown(now = Date.now()) {
  write({ ...read(), lastShownAt: now });
}

export function noteStarDismissed() {
  const m = read();
  write({ ...m, dismissals: m.dismissals + 1 });
}

export function noteStarClicked() {
  write({ ...read(), clicked: true });
}

/**
 * The repository's star count from the public GitHub API, cached for six hours in this browser. Null when it cannot be
 * read (rate limit, offline, repository not public yet): the prompt then shows no count.
 */
export async function starCount(): Promise<number | null> {
  try {
    const cached = JSON.parse(localStorage.getItem(COUNT_KEY) ?? "null") as { repo?: string; count?: number; at?: number } | null;
    if (cached?.repo === STAR_REPO && typeof cached.count === "number" && Date.now() - (cached.at ?? 0) < COUNT_TTL) return cached.count;
  } catch {
    /* ignore a broken cache */
  }
  try {
    const res = await fetch(`https://api.github.com/repos/${STAR_REPO}`, { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    const count = data && typeof data === "object" && "stargazers_count" in data && typeof data.stargazers_count === "number" ? data.stargazers_count : null;
    if (count === null) return null;
    try {
      localStorage.setItem(COUNT_KEY, JSON.stringify({ repo: STAR_REPO, count, at: Date.now() }));
    } catch {
      /* storage blocked */
    }
    return count;
  } catch {
    return null;
  }
}
