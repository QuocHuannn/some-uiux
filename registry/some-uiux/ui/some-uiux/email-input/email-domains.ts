/** @registry part-of="email-input" */
/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/email-input/email-domains.ts @51b9077. */

/**
 * Pure email helpers for EmailInput (no React, no DOM, so they also run on the server): a typo'd mailbox domain and the
 * domain it most likely meant, structural slips (two @, a stray dot), and the domains to offer while one is being typed.
 *
 * Changes from the source: a shorter global list (pass your own `domains` for a region), a completion helper moved here
 * from the component, and a diff helper the UI uses to mark the letters a fix changes.
 */

/** Widely used mailbox domains, most common first so a tie goes to the likelier one. Plain text, no logos. */
export const COMMON_EMAIL_DOMAINS = [
  "gmail.com",
  "yahoo.com",
  "outlook.com",
  "hotmail.com",
  "icloud.com",
  "live.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "zoho.com",
  "ymail.com",
  "msn.com",
  "me.com",
  "gmx.com",
  "mail.com",
  "fastmail.com",
  "hey.com",
  "yahoo.co.uk",
  "hotmail.co.uk",
];

/** Endings that are a slip of the finger away from .com, .net or .org. */
const TLD_TYPOS: Record<string, string> = {
  con: "com", cmo: "com", ocm: "com", vom: "com", xom: "com", cpm: "com", comm: "com", coom: "com", ccom: "com", cm: "com", om: "com",
  nte: "net", ner: "net", ogr: "org", rog: "org",
};

/** Edit distance where a swapped pair of letters costs 1, not 2 (optimal string alignment). */
export function editDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/**
 * The domain the address probably meant when its domain looks like a typo of a known one (gmial.con → gmail.com,
 * yaho.com → yahoo.com, "name@gmail" → gmail.com), or null when it is known, unknown or too far from anything.
 */
export function suggestEmailDomain(email: string, domains: readonly string[] = COMMON_EMAIL_DOMAINS): string | null {
  const at = email.lastIndexOf("@");
  if (at < 1) return null;
  const typed = email.slice(at + 1).toLowerCase();
  if (!typed || domains.includes(typed)) return null;

  // Fix an obviously mistyped ending first, so "hotmial.con" only needs one more edit.
  const parts = typed.split(".");
  const last = parts[parts.length - 1];
  if (parts.length > 1 && TLD_TYPOS[last]) parts[parts.length - 1] = TLD_TYPOS[last];
  const domain = parts.join(".");
  if (domains.includes(domain)) return domain;

  // "name@gmail" with no ending at all.
  if (!domain.includes(".")) return domains.find((d) => editDistance(domain, d.split(".")[0]) <= 1) ?? null;

  let best: string | null = null;
  let bestScore = Infinity;
  for (const candidate of domains) {
    const score = editDistance(domain, candidate);
    if (score < bestScore) [best, bestScore] = [candidate, score];
  }
  if (best && bestScore <= (domain.length >= 12 ? 2 : 1)) return best;
  return domain !== typed ? domain : null;
}

export interface EmailProblem {
  message: string;
  /** The repaired address, when there is one obvious repair. */
  fix?: string;
  /** Label of the button that applies `fix`. */
  fixLabel?: string;
}

/** Structural slips in an address (two @, a trailing dot, two dots in a row, a dot right after @), each with its repair. */
export function findEmailProblem(email: string): EmailProblem | null {
  const ats = email.match(/@+/g) ?? [];
  if (ats.join("").length > 1) {
    return ats.length === 1
      ? { message: "There is an extra @.", fix: email.replace(/@+/, "@"), fixLabel: "Remove the extra @" }
      : { message: "An address has only one @." };
  }
  if (/\.$/.test(email)) return { message: "The address ends with a dot.", fix: email.replace(/\.+$/, ""), fixLabel: "Remove the dot" };
  if (email.includes("..")) return { message: "The address has two dots in a row.", fix: email.replace(/\.{2,}/g, "."), fixLabel: "Remove the extra dot" };
  if (/@\./.test(email)) return { message: "The domain starts with a dot.", fix: email.replace(/@\.+/, "@"), fixLabel: "Remove the dot" };
  return null;
}

/**
 * Domains to offer while the part after @ is still being typed ("sam@ou" offers outlook.com), so the typo never gets
 * typed. Empty before the @, once the domain is complete, or when the address has more than one @.
 */
export function completeEmailDomain(email: string, domains: readonly string[] = COMMON_EMAIL_DOMAINS, limit = 5): string[] {
  const at = email.lastIndexOf("@");
  if (at < 1 || email.indexOf("@") !== at) return [];
  const typed = email.slice(at + 1).toLowerCase();
  if (domains.includes(typed)) return [];
  return domains.filter((domain) => domain.startsWith(typed)).slice(0, limit);
}

/**
 * The letters of `next` with the ones a fix adds or moves marked: everything outside the longest common subsequence
 * with `typed`. "gmial.con" → "gmail.com" marks two letters: the i that moves and the m that replaces the n.
 */
export function markChanges(typed: string, next: string): { char: string; changed: boolean }[] {
  const a = typed.toLowerCase();
  const b = next.toLowerCase();
  const L = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: { char: string; changed: boolean }[] = [];
  let i = 0;
  let j = 0;
  while (j < b.length) {
    if (i < a.length && a[i] === b[j]) {
      out.push({ char: next[j++], changed: false });
      i++;
    } else if (i < a.length && L[i + 1][j] >= L[i][j + 1]) i++;
    else out.push({ char: next[j++], changed: true });
  }
  return out;
}
