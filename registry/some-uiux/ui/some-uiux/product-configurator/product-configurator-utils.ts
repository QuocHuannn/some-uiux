/** @registry part-of="product-configurator" */
/* The choice without React: rules, the nearest combination that exists, price, delivery and the short code. */

export interface ConfigOption {
  id: string;
  label: string;
  description?: string;
  /** Added to the price, in minor units (cents). Negative takes off. */
  add?: number;
  /** Working days this option takes. The slowest one decides. */
  days?: number;
  /** Any CSS colour. A group whose options all have one is drawn as swatches. */
  swatch?: string;
  /** Why it cannot be had at all: "Back in March". It is shown and explained, not hidden. */
  soldOut?: string;
}

interface GroupBase {
  id: string;
  label: string;
  hint?: string;
}
export interface ConfigOneGroup extends GroupBase {
  kind?: "one";
  options: readonly ConfigOption[];
}
/** Extras: any number of them, or none. */
export interface ConfigManyGroup extends GroupBase {
  kind: "many";
  options: readonly ConfigOption[];
}
/** Words put on the product. */
export interface ConfigTextGroup extends GroupBase {
  kind: "text";
  maxLength: number;
  /** The signs that can be made. A sign outside it is named. */
  allow?: RegExp;
  placeholder?: string;
  add?: number;
  days?: number;
}
export type ConfigGroup = ConfigOneGroup | ConfigManyGroup | ConfigTextGroup;

/** What is chosen, by group: an option id, a list of them for extras, or the words. */
export type ConfigChoice = Readonly<Record<string, string | readonly string[]>>;

/** Matches any option, any extra, or any words. */
export const ANY = "*";

/** Options that do not go together: it applies when every group named holds one of the options named. */
export interface ConfigRule {
  not: Readonly<Record<string, string | readonly string[]>>;
  /** Said to the visitor, one sentence: "Oak legs carry at most 160 cm." */
  because: string;
}

const isMany = (g: ConfigGroup): g is ConfigManyGroup => g.kind === "many";
const isText = (g: ConfigGroup): g is ConfigTextGroup => g.kind === "text";
const list = (v: string | readonly string[] | undefined): readonly string[] => (v === undefined || v === "" ? [] : typeof v === "string" ? [v] : v);

/** The options chosen in a group; for words, the words. */
export const chosenIn = (choice: ConfigChoice, group: string) => list(choice[group]);

/** Whether a set of conditions holds: every group named has one of the options named. */
export const matches = (choice: ConfigChoice, when: ConfigRule["not"]) =>
  Object.entries(when).every(([group, want]) => {
    const have = list(choice[group]);
    const any = list(want);
    return any.includes(ANY) ? have.length > 0 : have.some((id) => any.includes(id));
  });

/** The rules a choice breaks. A rule that names no group is about nothing. */
export const brokenRules = (choice: ConfigChoice, rules: readonly ConfigRule[]) => rules.filter((r) => Object.keys(r.not).length > 0 && matches(choice, r.not));

/** The choice with one option picked, an extra turned over, or the words set. */
export function withPick(groups: readonly ConfigGroup[], choice: ConfigChoice, group: string, value: string): ConfigChoice {
  const g = groups.find((x) => x.id === group);
  if (!g) return choice;
  if (!isMany(g)) return { ...choice, [group]: value };
  const have = list(choice[group]);
  return { ...choice, [group]: have.includes(value) ? have.filter((id) => id !== value) : g.options.filter((o) => o.id === value || have.includes(o.id)).map((o) => o.id) };
}

/** An amount in whole minor units. Each is rounded on its own, so the lines on the page add up to the total. */
export const whole = (amount = 0) => Math.round(amount) || 0;

/** Sum of the base price and everything chosen. */
export function priceOf(groups: readonly ConfigGroup[], choice: ConfigChoice, base: number): number {
  return linesOf(groups, choice).reduce((n, l) => n + l.amount, whole(base));
}

export interface ConfigLine {
  group: string;
  /** Name of the group, or of the extra. */
  label: string;
  value: string;
  amount: number;
}

/** What is chosen as lines, in the order of the groups. */
export function linesOf(groups: readonly ConfigGroup[], choice: ConfigChoice): ConfigLine[] {
  return groups.flatMap((g): ConfigLine[] => {
    const have = list(choice[g.id]);
    if (isText(g)) return have[0]?.trim() ? [{ group: g.id, label: g.label, value: have[0].trim(), amount: whole(g.add) }] : [];
    return g.options.filter((o) => have.includes(o.id)).map((o) => ({ group: g.id, label: g.label, value: o.label, amount: whole(o.add) }));
  });
}

/** Working days until it is ready, and what takes that long. */
export function leadOf(groups: readonly ConfigGroup[], choice: ConfigChoice, base: number): { days: number; because?: string } {
  let days = base;
  let because: string | undefined;
  for (const g of groups) {
    const have = list(choice[g.id]);
    const slow = isText(g) ? (have[0]?.trim() ? [{ label: g.label, days: g.days }] : []) : g.options.filter((o) => have.includes(o.id));
    for (const o of slow)
      if ((o.days ?? 0) > days) {
        days = o.days!;
        because = o.label;
      }
  }
  return { days, because };
}

/** The day `n` working days after `from`. Saturdays and Sundays do not count. */
export function addWorkingDays(from: Date, n: number): Date {
  const d = new Date(from);
  let left = n;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() % 6) left--;
  }
  return d;
}

/* ── The nearest combination that exists ── */

export interface ConfigChange {
  group: string;
  /** What went out and what came in, by label. */
  from: string[];
  to: string[];
}

/** What is different between two choices. */
export function changesBetween(groups: readonly ConfigGroup[], a: ConfigChoice, b: ConfigChoice): ConfigChange[] {
  return groups.flatMap((g) => {
    const x = list(a[g.id]);
    const y = list(b[g.id]);
    const label = (id: string) => (isText(g) ? id : (g.options.find((o) => o.id === id)?.label ?? id));
    const from = x.filter((id) => !y.includes(id)).map(label);
    const to = y.filter((id) => !x.includes(id)).map(label);
    return from.length || to.length ? [{ group: g.id, from, to }] : [];
  });
}

/**
 * The combination that exists and is closest to `choice`: the fewest groups changed, then the smallest change in price.
 * `keep` is the group that stays as it is, the one just picked in. Null when nothing goes with it.
 */
export function nearestChoice(groups: readonly ConfigGroup[], rules: readonly ConfigRule[], choice: ConfigChoice, keep?: string): ConfigChoice | null {
  const price = priceOf(groups, choice, 0);
  const position = (c: ConfigChoice) => groups.reduce((n, g) => n + (isText(g) || isMany(g) ? 0 : Math.abs(g.options.findIndex((o) => list(c[g.id]).includes(o.id)) - g.options.findIndex((o) => list(choice[g.id]).includes(o.id)))), 0);
  let best: { choice: ConfigChoice; off: number; steps: number } | null = null;
  // Every repair changes a group of a broken rule, so only those are tried: each group once, but extras go one by one.
  // `tries` ends the search where rules shut out almost everything, so a bad catalogue cannot hang the page.
  let tries = 20000;
  const repair = (c: ConfigChoice, changed: ReadonlySet<string>, left: number) => {
    if (tries-- <= 0) return;
    const broken = brokenRules(c, rules)[0];
    if (!broken) {
      const found = { choice: c, off: Math.abs(priceOf(groups, c, 0) - price), steps: position(c) };
      if (!best || found.off < best.off || (found.off === best.off && found.steps < best.steps)) best = found;
      return;
    }
    for (const [id, want] of Object.entries(broken.not)) {
      const g = groups.find((x) => x.id === id);
      const again = changed.has(id);
      if (!g || id === keep || (again ? !isMany(g) : !left)) continue;
      const next = new Set(changed).add(id);
      if (isText(g)) repair({ ...c, [id]: "" }, next, left - 1);
      else if (isMany(g)) {
        const bad = list(want);
        repair({ ...c, [id]: list(c[id]).filter((x) => !bad.includes(x) && !bad.includes(ANY)) }, next, again ? left : left - 1);
      } else for (const o of g.options) if (!o.soldOut && !list(c[id]).includes(o.id)) repair({ ...c, [id]: o.id }, next, left - 1);
    }
  };
  for (let depth = 0; depth <= groups.length && !best && tries > 0; depth++) repair(choice, new Set(), depth);
  return best && (best as { choice: ConfigChoice }).choice;
}

/** A whole choice from a part of one: what is missing takes the first option, what is unknown goes, and what does not go together is put right. */
export function settle(groups: readonly ConfigGroup[], rules: readonly ConfigRule[], given: ConfigChoice = {}): ConfigChoice {
  const full: Record<string, string | readonly string[]> = {};
  for (const g of groups) {
    const have = list(given[g.id]);
    if (isText(g)) full[g.id] = [...(have[0] ?? "")].slice(0, g.maxLength).join("");
    else if (isMany(g)) full[g.id] = g.options.filter((o) => !o.soldOut && have.includes(o.id)).map((o) => o.id);
    else full[g.id] = (g.options.find((o) => !o.soldOut && have.includes(o.id)) ?? g.options.find((o) => !o.soldOut) ?? g.options[0])?.id ?? "";
  }
  return nearestChoice(groups, rules, full) ?? full;
}

/** The first sign of `text` that cannot be made. */
export const badSign = (g: ConfigTextGroup, text: string) => (g.allow ? [...text].find((ch) => !new RegExp(g.allow!.source, g.allow!.flags.replace(/[gy]/g, "")).test(ch)) : undefined);

/* ── The code ──
   One sign per group (two for more than 32 options), two or more for extras, two that check it, and the words after a dot.
   Signs are 0-9 and A-Z without I, L, O and U, so it can be read out. Options added at the end of a group, and groups added
   at the end, keep old codes good. An option that was moved or replaced fails the check. */

const SIGNS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
type ConfigPickGroup = ConfigOneGroup | ConfigManyGroup;
const least = (g: ConfigPickGroup) => (isMany(g) ? 2 : 1);
const widthOf = (g: ConfigPickGroup) => Math.max(least(g), Math.ceil(isMany(g) ? g.options.length / 5 : Math.log(g.options.length) / Math.log(32) - 1e-9));
const withOptions = (groups: readonly ConfigGroup[]) => groups.filter((g): g is ConfigPickGroup => !isText(g) && g.options.length > 0);

function check(ids: readonly string[]): string {
  let h = 2166136261;
  for (const ch of ids.join("\u0001")) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619) >>> 0;
  return SIGNS[h % 32]! + SIGNS[(h >>> 5) % 32]!;
}
const toWords = (texts: string[]) => btoa(String.fromCharCode(...new TextEncoder().encode(texts.join("\n")))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromWords = (s: string) => new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))).split("\n");

/** A short code for a choice, such as "2041-0XK". Words follow after a dot. */
export function encodeChoice(groups: readonly ConfigGroup[], choice: ConfigChoice): string {
  let body = "";
  const ids: string[] = [];
  for (const g of withOptions(groups)) {
    const on = g.options.map((o) => list(choice[g.id]).includes(o.id));
    const first = Math.max(0, on.indexOf(true));
    for (let i = 0; i < widthOf(g); i++) body += SIGNS[isMany(g) ? on.slice(i * 5, i * 5 + 5).reduce((n, x, b) => n + (x ? 1 << b : 0), 0) : Math.floor(first / 32 ** i) % 32];
    ids.push(...g.options.filter((_, i) => (isMany(g) ? on[i] : i === first)).map((o) => `${g.id}.${o.id}`));
  }
  const texts = groups.filter(isText).map((g) => (list(choice[g.id])[0] ?? "").trim().replace(/\s*\n\s*/g, " "));
  const all = body + check(ids);
  return all.replace(/(.{4})(?=.)/g, "$1-") + (texts.some(Boolean) ? `.${toWords(texts)}` : "");
}

/** The choice behind a code, or null when it is not one of this product. */
export function decodeChoice(groups: readonly ConfigGroup[], code: string): ConfigChoice | null {
  const dot = code.indexOf(".");
  const signs = (dot < 0 ? code : code.slice(0, dot)).toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  if (signs.length < 3 || [...signs].some((c) => !SIGNS.includes(c))) return null;
  const read = ([g, ...rest]: readonly ConfigPickGroup[], body: string, ids: readonly string[], choice: ConfigChoice): ConfigChoice | null => {
    // Groups that are left over were added after the code was made.
    if (!g || !body) return !body && check(ids) === signs.slice(-2) ? choice : null;
    // A group that has grown since may have been written with fewer signs.
    for (let w = widthOf(g); w >= least(g); w--) {
      const part = [...body.slice(0, w)].map((c) => SIGNS.indexOf(c));
      if (part.length < w) continue;
      const at = part.reduce((n, d, i) => n + d * 32 ** i, 0);
      const on = g.options.filter((_, i) => (isMany(g) ? (part[Math.floor(i / 5)] ?? 0) & (1 << (i % 5)) : i === at)).map((o) => o.id);
      if (!isMany(g) && !on.length) continue;
      const found = read(rest, body.slice(w), [...ids, ...on.map((id) => `${g.id}.${id}`)], { ...choice, [g.id]: isMany(g) ? on : on[0]! });
      if (found) return found;
    }
    return null;
  };
  const texts = groups.filter(isText);
  let words: string[] = [];
  if (dot >= 0)
    try {
      words = fromWords(code.slice(dot + 1).trim());
    } catch {
      return null;
    }
  return read(withOptions(groups), signs.slice(0, -2), [], Object.fromEntries(texts.map((g, i) => [g.id, words[i] ?? ""])));
}
