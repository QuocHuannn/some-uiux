/** @registry part-of="template-forum" */
/* What the forum knows, without React: the types, the search, the count of which part it was, and every change as data. */

export interface Part {
  id: string;
  /** "Fuel cap" */
  name: string;
  /** How it reads in a sentence: "the fuel cap". */
  the: string;
}
export interface Person {
  id: string;
  name: string;
  place: string;
  /** "1978, red" */
  machine?: string;
  /** May hide posts, close threads and mark an answer for somebody else. */
  mod?: boolean;
}
export interface Quote {
  post: string;
  text: string;
}
export interface Post {
  id: string;
  by: string;
  /** ISO with an offset or Z. */
  at: string;
  /** Paragraphs are split by an empty line. */
  body: string;
  quotes?: Quote[];
  /** Who said thanks. */
  thanks?: string[];
  reports?: { by: string; why: string }[];
  /** Somebody looked at the reports and left it up. */
  kept?: { by: string };
  /** `part` is what it was the answer for, so showing it again gives the answer back. */
  hidden?: { by: string; why: string; part?: string };
}
export interface Thread {
  id: string;
  title: string;
  /** The first is the question. */
  posts: Post[];
  /** What the asker suspects. */
  guess?: string;
  /** The reply that fixed it, and the part it turned out to be. */
  answer?: { post: string; part: string };
  /** Not a fault, so there is nothing to solve. */
  talk?: boolean;
  closed?: boolean;
  followers?: string[];
}
export interface Forum {
  name: string;
  /** "one Finnish moped" */
  about: string;
  locale: string;
  /** Every reader sees dates in this zone, so the server and the browser print the same. */
  timeZone: string;
  parts: Part[];
  people: Person[];
  threads: Thread[];
  /** Words that mean the same to the search. */
  words: string[][];
  /** Offered under the search. */
  examples: string[];
  /** Why a post can be reported or hidden. */
  reasons: string[];
  /** Above the ask form. */
  askHint: string;
  /** In the machine field of the ask form. */
  machineHint: string;
}

export type Change =
  | { kind: "ask"; thread: Thread }
  | { kind: "reply"; thread: string; post: Post }
  | { kind: "mark"; thread: string; post: string; part: string }
  | { kind: "unmark"; thread: string }
  | { kind: "thank" | "keep" | "unkeep" | "restore"; thread: string; post: string; by: string }
  | { kind: "report" | "hide"; thread: string; post: string; by: string; why: string }
  | { kind: "follow" | "close"; thread: string; by: string };

const flip = (list: string[] = [], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

/** One change in, a new forum out. The same function can run on your server. */
export function apply(forum: Forum, c: Change): Forum {
  if (c.kind === "ask") return { ...forum, threads: [c.thread, ...forum.threads] };
  const post = (t: Thread, id: string, edit: (p: Post) => Post): Thread => ({ ...t, posts: t.posts.map((p) => (p.id === id ? edit(p) : p)) });
  const next = (t: Thread): Thread => {
    switch (c.kind) {
      case "reply":
        // The same post can arrive twice: from saving it and from the live feed.
        return t.posts.some((p) => p.id === c.post.id) ? t : { ...t, posts: [...t.posts, c.post] };
      case "mark":
        return { ...t, answer: { post: c.post, part: c.part } };
      case "unmark":
        return { ...t, answer: undefined };
      case "thank":
        return post(t, c.post, (p) => ({ ...p, thanks: flip(p.thanks, c.by) }));
      case "report":
        return post(t, c.post, (p) => ({ ...p, reports: [...(p.reports ?? []).filter((r) => r.by !== c.by), { by: c.by, why: c.why }], kept: undefined }));
      case "keep":
        return post(t, c.post, (p) => ({ ...p, kept: { by: c.by } }));
      case "unkeep":
        return post(t, c.post, (p) => ({ ...p, kept: undefined }));
      case "hide":
        // A hidden post cannot stay the answer. The reports stay with it, so restoring puts everything back as it was.
        return t.answer?.post === c.post
          ? { ...post(t, c.post, (p) => ({ ...p, hidden: { by: c.by, why: c.why, part: t.answer!.part } })), answer: undefined }
          : post(t, c.post, (p) => ({ ...p, hidden: { by: c.by, why: c.why } }));
      case "restore": {
        const part = t.posts.find((p) => p.id === c.post)?.hidden?.part;
        return { ...post(t, c.post, (p) => ({ ...p, hidden: undefined })), answer: t.answer ?? (part ? { post: c.post, part } : undefined) };
      }
      case "follow":
        return { ...t, followers: flip(t.followers, c.by) };
      case "close":
        return { ...t, closed: !t.closed };
    }
  };
  return { ...forum, threads: forum.threads.map((t) => (t.id === c.thread ? next(t) : t)) };
}

/* ── Search ── */

const LITTLE = new Set("a an and the it its is are was be been i im ive my me you your to of in on at for with when then than that this so but or if as do does did not no how what why which can will just get got has have after before from by up out only very really some any much many my mine there wont dont doesnt cant isnt wasnt didnt still every time gets get getting goes go going keeps".split(" "));

const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f’']/g, "");

/** "stopped" and "stops" are both "stop". Good enough for finding, not for grammar. */
export function stem(word: string): string {
  const w = plain(word);
  if (w.length < 4) return w;
  const s = w.replace(/(?:ies)$/, "y").replace(/(?:ing|ed|es|s)$/, "");
  const short = s.length < 3 ? w : s;
  return short.replace(/([bdgklmnprt])\1$/, "$1").replace(/e$/, "");
}

export interface Word {
  /** Stems that count as this word. */
  stems: string[];
  /** Still being typed: the start of a word is enough. */
  start?: string;
}

/** What was typed, as words to look for. Little words are left out. */
export function readQuery(text: string, groups: readonly string[][]): Word[] {
  const raw = plain(text).match(/[\p{L}\p{N}]+/gu) ?? [];
  const open = /[\p{L}\p{N}]$/u.test(text);
  const last = raw[raw.length - 1];
  // One letter at the end is a word that has only just been started.
  const kept = raw.filter((w) => !LITTLE.has(w) && !(open && w === last && w.length < 2 && raw.length > 1));
  const seen = new Set<string>();
  const out: Word[] = [];
  for (const w of kept) {
    const s = stem(w);
    const group = groups.find((g) => g.some((x) => stem(x) === s));
    const stems = group ? [...new Set(group.map(stem))] : [s];
    if (seen.has(stems[0]!)) continue;
    seen.add(stems[0]!);
    out.push({ stems, start: open && w === last && w.length > 2 && !group ? w : undefined });
  }
  return out;
}

const hit = (token: string, w: Word) => w.stems.includes(stem(token)) || (!!w.start && plain(token).startsWith(w.start));

/** The text cut into pieces, with the found words marked. */
export function marks(text: string, words: readonly Word[]): { text: string; on: boolean }[] {
  if (!words.length) return [{ text, on: false }];
  const out: { text: string; on: boolean }[] = [];
  for (const piece of text.split(/([\p{L}\p{N}’']+)/u)) {
    if (!piece) continue;
    const on = /[\p{L}\p{N}]/u.test(piece) && words.some((w) => hit(piece, w));
    const last = out[out.length - 1];
    if (last && last.on === on) last.text += piece;
    else out.push({ text: piece, on });
  }
  return out;
}

const tokens = (s: string) => s.match(/[\p{L}\p{N}’']+/gu) ?? [];

export interface Found {
  thread: Thread;
  score: number;
  /** The sentence that shows why it was found. */
  line: string;
  /** The words are in the question itself. Otherwise somebody only mentioned them in a reply, and it does not count. */
  asked: boolean;
}

/** Reported, and nobody has looked at it yet. */
export const flagged = (p: Post) => !!p.reports?.length && !p.kept && !p.hidden;
const visible = (t: Thread) => t.posts.filter((p) => !p.hidden);
/** What the search may read: nothing hidden, and nothing somebody has reported until it has been looked at. */
const trusted = (t: Thread) => t.posts.filter((p) => !p.hidden && !flagged(p));
const sentences = (s: string) => s.match(/[^.!?\n]+[.!?]*/g)?.map((x) => x.trim()).filter(Boolean) ?? [];

/** The sentence with the most of the words, and then the one long enough to say something. */
function telling(posts: readonly Post[], words: readonly Word[]): string {
  let line = "";
  let best = -1;
  for (const p of posts)
    for (const s of sentences(p.body)) {
      const n = words.filter((w) => tokens(s).some((x) => hit(x, w))).length * 100 + Math.min(40, s.length);
      if (n > best) {
        best = n;
        line = s;
      }
    }
  return line;
}

export interface Results {
  found: Found[];
  /** No question has all of the words, so these have most of them. */
  some: boolean;
  /** When few questions have every word: the ones that miss only one. They are not counted. */
  close: Found[];
}

/**
 * The questions with the most of the words, best first, then the threads where they only come up in a reply. A word in a
 * reply never outranks a question: "engine dies when hot" is about dying when hot, whoever happened to say "engine".
 */
export function search(threads: readonly Thread[], words: readonly Word[]): Results {
  if (!words.length) return { found: threads.map((thread) => ({ thread, score: 0, line: "", asked: true })), some: false, close: [] };
  const all = threads.map((thread) => {
    const posts = trusted(thread);
    const title = tokens(thread.title);
    const first = tokens(posts[0]?.body ?? "");
    const rest = posts.slice(1).flatMap((p) => tokens(p.body));
    let score = 0;
    let have = 0;
    let inQuestion = 0;
    for (const w of words) {
      const s = title.some((x) => hit(x, w)) ? 5 : first.some((x) => hit(x, w)) ? 3 : rest.some((x) => hit(x, w)) ? 1 : 0;
      if (s) have++;
      if (s > 1) inQuestion++;
      score += s;
    }
    return { thread, score, have, inQuestion };
  });
  // One word out of three is a coincidence, not a match.
  const enough = (n: number) => n > 0 && n * 2 >= words.length;
  const best = (list: typeof all, asked: boolean): Found[] =>
    list
      .sort((a, b) => b.score - a.score || lastAt(b.thread) - lastAt(a.thread))
      // The sentence comes from where the words were found, so "In a reply" is true.
      .map(({ thread, score }) => ({ thread, score, asked, line: telling(asked ? trusted(thread).slice(0, 1) : trusted(thread).filter((p) => p !== thread.posts[0]), words) }));
  const most = Math.max(0, ...all.map((x) => x.inQuestion));
  if (enough(most)) {
    const asked = all.filter((x) => x.inQuestion === most);
    const close = asked.length < 4 && words.length > 2 && enough(most - 1) ? all.filter((x) => x.inQuestion === most - 1) : [];
    const said = all.filter((x) => x.inQuestion < most && x.have >= Math.min(most + 1, words.length) && !close.includes(x));
    return { found: [...best(asked, true), ...best(said, false)], some: most < words.length, close: best(close, true) };
  }
  const have = Math.max(0, ...all.map((x) => x.have));
  return enough(have) ? { found: best(all.filter((x) => x.have === have), false), some: have < words.length, close: [] } : { found: [], some: false, close: [] };
}

/** Other questions with at least two words of this one's title, closest first. */
export function near(threads: readonly Thread[], of: Thread, groups: readonly string[][]): Thread[] {
  const words = readQuery(`${of.title}.`, groups);
  return threads
    .filter((t) => t.id !== of.id && !t.talk)
    .map((t) => {
      const title = tokens(t.title);
      const all = [...title, ...tokens(t.posts[0]?.body ?? "")];
      return { t, n: words.filter((w) => all.some((x) => hit(x, w))).length, top: words.filter((w) => title.some((x) => hit(x, w))).length };
    })
    .filter((x) => x.n > 1)
    .sort((a, b) => b.n - a.n || b.top - a.top)
    .map((x) => x.t);
}

/* ── Counting ── */

/** How often it was which part, most often first; parts with the same count keep the order of the machine. */
export function tally(threads: readonly Thread[], parts: readonly Part[]): { part: Part; count: number }[] {
  const n = new Map<string, number>();
  for (const t of threads) if (t.answer) n.set(t.answer.part, (n.get(t.answer.part) ?? 0) + 1);
  return parts.map((part) => ({ part, count: n.get(part.id) ?? 0 })).filter((x) => x.count > 0).sort((a, b) => b.count - a.count);
}

/** A thread is about a part when it was that part, or, while it is open, when that is the guess. */
export const aboutPart = (t: Thread, part: string) => (t.answer ? t.answer.part === part : t.guess === part);

export const lastAt = (t: Thread) => Math.max(...t.posts.map((p) => Date.parse(p.at)));
export const unread = (t: Thread, me: string, seen: string | undefined) => (seen ? visible(t).filter((p) => p.by !== me && Date.parse(p.at) > Date.parse(seen)).length : 0);
export const reported = (threads: readonly Thread[]) => threads.flatMap((t) => t.posts.filter(flagged).map((post) => ({ thread: t, post })));

/** "3 times", "twice", "once" */
export const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
export const list = (items: string[]) => (items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;

/** A quote never carries more than a few lines: the rest is one press away. */
export const trim = (s: string, n = 280) => {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, t.lastIndexOf(" ", n)) || t.slice(0, n)}…` : t;
};
