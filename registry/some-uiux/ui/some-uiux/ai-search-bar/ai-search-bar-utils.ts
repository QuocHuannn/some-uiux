/** @registry part-of="ai-search-bar" */

/*
 * Pure helpers and the sample data for AI Search Bar: a small client-side search over a shipping platform's help
 * articles, shipments and tickets, a scripted answer stream for the demo, the chunker that paces streamed text and
 * the inline parser for citations and code.
 */

export type AiSearchStatus = "open" | "in-progress" | "waiting" | "resolved";

export interface AiSearchResult {
  id: string;
  /** Group id; results with an unknown group land under Other. */
  group: string;
  title: string;
  /** Muted text after the title. Hidden on narrow cards. */
  description?: string;
  /** Right-aligned detail, such as a type or an age. */
  meta?: string;
  /** Ticket or task status, shown as an icon and a word instead of meta. */
  status?: AiSearchStatus;
  href?: string;
}

/** One piece of a streamed answer: the ids it will cite (send first), then text with [n] markers and `code`. */
export type AiSearchAnswerChunk = { sources: string[] } | { text: string };

export interface AiSearchAnswerRequest {
  query: string;
  /** The results on screen when the question was asked. */
  results: AiSearchResult[];
  signal: AbortSignal;
}

export const SAMPLE_RESULTS: AiSearchResult[] = [
  { id: "help-customs", group: "help", title: "Customs holds and how to release them", description: "Shipping rules", meta: "Guide" },
  { id: "help-invoice", group: "help", title: "Attaching a commercial invoice", description: "Customs documents", meta: "Guide" },
  { id: "help-duties", group: "help", title: "Duties and taxes at the border", description: "Billing", meta: "Guide" },
  { id: "help-refund-duties", group: "help", title: "Refunding duties after a return", description: "Billing", meta: "Guide" },
  { id: "help-tracking", group: "help", title: "Tracking events, one by one", description: "Tracking", meta: "Reference" },
  { id: "help-address", group: "help", title: "Changing a delivery address", description: "Shipments", meta: "Guide" },
  { id: "help-returns", group: "help", title: "Return labels for international orders", description: "Returns", meta: "Guide" },
  { id: "ship-48213", group: "shipments", title: "Order #48213", description: "Lisbon to Toronto, held at customs", meta: "2 days" },
  { id: "ship-48177", group: "shipments", title: "Order #48177", description: "Porto to Chicago, out for delivery", meta: "Today" },
  { id: "ship-47950", group: "shipments", title: "Order #47950", description: "Lisbon to Sydney, invoice missing", meta: "5 days" },
  { id: "ship-47821", group: "shipments", title: "Order #47821", description: "Faro to Montreal, return in transit", meta: "1 week" },
  { id: "tkt-3307", group: "tickets", title: "Customs slowdown on the Rotterdam lane", description: "SUP-3307", status: "in-progress" },
  { id: "tkt-3291", group: "tickets", title: "Invoice upload fails on older browsers", description: "SUP-3291", status: "waiting" },
  { id: "tkt-3254", group: "tickets", title: "Duties charged twice on one order", description: "SUP-3254", status: "resolved" },
  { id: "tkt-3240", group: "tickets", title: "Address change after dispatch", description: "SUP-3240", status: "open" },
];

export const SAMPLE_RECENT = ["customs hold", "#48177", "return labels"];
export const SAMPLE_SUGGESTIONS = ["Which orders are missing an invoice?", "How do I get duties refunded?", "Why is a parcel stuck at customs?"];
export const DEMO_QUERY = "customs hold";

const words = (q: string) => q.toLowerCase().split(/[^\p{L}\p{N}#]+/u).filter(Boolean);
const escape = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Matches `term` at the start of a word, so "hold" finds "holds" but "ho" does not light up "show". */
const wordStart = (term: string, flags = "iu") => new RegExp(`(?<![\\p{L}\\p{N}])${escape(term)}`, flags);

/**
 * Results that contain any word of the query (a word may be the start of a longer one), ranked by how many words
 * match, title matches counting double. At most `perGroup` per group.
 */
export function searchSamples(query: string, data: AiSearchResult[] = SAMPLE_RESULTS, perGroup = 4): AiSearchResult[] {
  const terms = words(query);
  if (!terms.length) return [];
  const scored: { r: AiSearchResult; score: number; i: number }[] = [];
  data.forEach((r, i) => {
    const title = r.title.toLowerCase();
    const rest = [r.description, r.meta, r.status, r.id].filter(Boolean).join(" ").toLowerCase();
    let score = 0;
    for (const t of terms) {
      const re = wordStart(t);
      if (re.test(title)) score += 2;
      else if (re.test(rest)) score += 1;
    }
    if (score > 0) scored.push({ r, score, i });
  });
  scored.sort((a, b) => b.score - a.score || a.i - b.i);
  const count = new Map<string, number>();
  return scored
    .filter(({ r }) => {
      const n = count.get(r.group) ?? 0;
      count.set(r.group, n + 1);
      return n < perGroup;
    })
    .map(({ r }) => r);
}

/** Splits `text` into plain and matched parts: each query word of two or more characters, at a word start. */
export function highlightParts(text: string, query: string): { text: string; match: boolean }[] {
  const terms = words(query).filter((t) => t.length > 1);
  if (!terms.length) return [{ text, match: false }];
  const re = new RegExp(`((?<![\\p{L}\\p{N}])(?:${terms.map(escape).join("|")}))`, "giu");
  // Splitting on a capturing group puts the matches at the odd indices.
  return text
    .split(re)
    .map((part, i) => ({ text: part, match: i % 2 === 1 }))
    .filter((p) => p.text);
}

const PACE = [4, 6, 3, 8, 5, 7];

/**
 * Length of the next chunk to show from `pending`: 3 to 8 whole words, with a `code` span counted as one word.
 * Before the stream has finished it waits for whole words and closed code spans. 0 means wait.
 */
export function nextChunk(pending: string, turn: number, finished: boolean): number {
  if (!pending) return 0;
  const want = PACE[turn % PACE.length]!;
  const re = /`[^`]*`\S*\s+|`[^`]*`\S*$|[^\s`]+\s+|[^\s`]+$|`[^`]*$/g;
  let end = 0;
  let n = 0;
  for (let m = re.exec(pending); m && n < want; m = re.exec(pending)) {
    const atEnd = m.index + m[0].length === pending.length;
    const open = m[0].startsWith("`") && (m[0].match(/`/g)?.length ?? 0) < 2;
    if (!finished && (open || (atEnd && !/\s$/.test(m[0])))) break;
    end = m.index + m[0].length;
    n++;
  }
  return finished && n === 0 ? pending.length : end;
}

export type InlinePart = { kind: "text"; text: string } | { kind: "cite"; n: number } | { kind: "code"; text: string };

/** Splits answer text into plain text, [n] citations and `code` spans. */
export function parseInline(text: string): InlinePart[] {
  const out: InlinePart[] = [];
  const re = /\[(\d{1,2})\]|`([^`]+)`/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push({ kind: "text", text: text.slice(last, m.index) });
    out.push(m[1] ? { kind: "cite", n: Number(m[1]) } : { kind: "code", text: m[2]! });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ kind: "text", text: text.slice(last) });
  return out;
}

/** The answer as plain text for the clipboard: citations dropped, code marks removed. */
export const plainAnswer = (text: string) =>
  text
    .replace(/\s?\[\d{1,2}\]/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+([.,;:])/g, "$1")
    .trim();

/** Citation numbers that have appeared in `text`. */
export function citedNumbers(text: string): Set<number> {
  const set = new Set<number>();
  for (const m of text.matchAll(/\[(\d{1,2})\]/g)) set.add(Number(m[1]));
  return set;
}

const CUSTOMS_ANSWER =
  "Order #48213 is waiting on its commercial invoice [1], the same gap behind the Rotterdam slowdown in SUP-3307 [2]. Attach the file from the order with `Attach invoice`; customs then usually clears a parcel within two business days [3].";

/** The demo's answer: a scripted reply for customs questions, otherwise a short pointer to the top results. */
export function demoAnswer(query: string, results: AiSearchResult[]): { sources: string[]; text: string } {
  const q = query.toLowerCase();
  if (/customs|held|stuck|hold/.test(q)) return { sources: ["ship-48213", "tkt-3307", "help-customs"], text: CUSTOMS_ANSWER };
  if (/invoice/.test(q))
    return {
      sources: ["ship-47950", "ship-48213", "help-invoice"],
      text: "Two orders have no commercial invoice yet: #47950 to Sydney [1] and #48213 to Toronto [2]. Both stay at the border until one is attached, which takes a minute from the order page [3].",
    };
  if (/dut(y|ies)|refund/.test(q))
    return {
      sources: ["help-refund-duties", "tkt-3254"],
      text: "Duties come back automatically once a return is scanned at the origin warehouse, usually within ten days [1]. If an order was charged twice, support refunds the extra charge directly, as in SUP-3254 [2].",
    };
  const top = results.slice(0, 2);
  if (!top.length) return { sources: [], text: `Nothing in help, shipments or tickets mentions “${query}”. Try other words, or an order or ticket number.` };
  return { sources: top.map((r) => r.id), text: top.length > 1 ? `The closest matches are “${top[0]!.title}” [1] and “${top[1]!.title}” [2]. Open one for the details, or ask a more specific question.` : `The closest match is “${top[0]!.title}” [1]. Open it for the details, or ask a more specific question.` };
}

/** A scripted stream: the sources, then the text in uneven pieces, after a short wait. Honours the signal. */
export async function* streamDemoAnswer(request: AiSearchAnswerRequest): AsyncGenerator<AiSearchAnswerChunk> {
  const { sources, text } = demoAnswer(request.query, request.results);
  const pause = (ms: number) => {
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    const timer = setTimeout(resolve, ms);
    request.signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(request.signal.reason);
    }, { once: true });
    return promise;
  };
  await pause(520);
  yield { sources };
  for (let i = 0; i < text.length; ) {
    const size = 14 + ((i * 7) % 23);
    yield { text: text.slice(i, i + size) };
    i += size;
    await pause(45);
  }
}
