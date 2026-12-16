/**
 * Types, the sample corpus, the local retriever and the ingestion stepper behind Knowledge Base.
 */

export type SourceKind = "pdf" | "page" | "doc" | "web" | "file";
export type IngestStep = "parse" | "chunk" | "embed" | "index";
export type SourceStatus = "queued" | IngestStep | "indexed" | "failed";

export const STEPS: IngestStep[] = ["parse", "chunk", "embed", "index"];
export const STEP_LABEL: Record<IngestStep, string> = { parse: "Parse", chunk: "Chunk", embed: "Embed", index: "Index" };

export interface KnowledgeSource {
  id: string;
  name: string;
  kind: SourceKind;
  pages: number;
  chunks: number;
  tokens: number;
  status: SourceStatus;
  /** How far into its current step, from 0 to 1. */
  progress?: number;
  failedStep?: IngestStep;
  error?: string;
  /** A failure that cannot be retried offers Remove instead. */
  permanent?: boolean;
}

export interface KnowledgeChunk {
  id: string;
  sourceId: string;
  /** Order inside its source, for neighbours. */
  index: number;
  /** Free text: a page, a heading or a path. */
  location: string;
  text: string;
}

export interface RetrievalHit {
  id: string;
  sourceId: string;
  text: string;
  location?: string;
  /** 0 to 1. */
  similarity: number;
  /** Reranker score, 0 to 1. */
  relevance?: number;
  before?: string;
  after?: string;
}

export interface SearchSettings {
  chunkSize: number;
  overlap: number;
  topK: number;
  hybrid: boolean;
  rerank: boolean;
  embeddingModel: string;
}

export const DEFAULT_SETTINGS: SearchSettings = { embeddingModel: "dense-small", chunkSize: 400, overlap: 40, topK: 5, rerank: false, hybrid: true };

export const sampleEmbeddingModels = [
  { value: "dense-small", label: "Dense small, 384 dims" },
  { value: "dense-large", label: "Dense large, 1024 dims" },
  { value: "multilingual", label: "Multilingual, 768 dims" },
];

/* ── Sample: a public library's help desk ── */

export const sampleSources: KnowledgeSource[] = [
  { id: "borrowing", name: "Borrowing rules 2025.pdf", kind: "pdf", pages: 9, chunks: 31, tokens: 13400, status: "indexed" },
  { id: "rooms", name: "Study rooms and makerspace", kind: "page", pages: 4, chunks: 12, tokens: 5100, status: "indexed" },
  { id: "site", name: "library.example/help", kind: "web", pages: 41, chunks: 0, tokens: 0, status: "embed", progress: 0.35 },
  { id: "minutes", name: "Board minutes, scanned.pdf", kind: "pdf", pages: 0, chunks: 0, tokens: 0, status: "failed", failedStep: "parse", error: "The file is password-protected, so no text could be read.", permanent: true },
];

/** Final counts for sources the simulation is still ingesting. */
export const SAMPLE_TARGETS: Record<string, { pages: number; chunks: number; tokens: number }> = {
  site: { pages: 41, chunks: 118, tokens: 47200 },
};

export const sampleChunks: KnowledgeChunk[] = [
  { id: "b1", sourceId: "borrowing", index: 0, location: "p. 1", text: "Anyone who lives, works or studies in the county can get a library card for free. Bring a photo ID and something with your current address." },
  { id: "b2", sourceId: "borrowing", index: 1, location: "p. 2", text: "Books and audiobooks can be borrowed for three weeks. You can renew an item twice online or at the desk unless someone has placed a hold on it." },
  { id: "b3", sourceId: "borrowing", index: 2, location: "p. 3", text: "DVDs and video games are lent for one week and cannot be renewed. Up to five DVDs can be out on one card at a time." },
  { id: "b4", sourceId: "borrowing", index: 3, location: "p. 4", text: "There are no late fees for children's and teen items. Adult items cost 25 cents a day once they are overdue, up to 5 dollars per item." },
  { id: "b5", sourceId: "borrowing", index: 4, location: "p. 6", text: "A lost or damaged item is charged at its replacement price. If you find it within 60 days and return it, the charge is removed." },
  { id: "b6", sourceId: "borrowing", index: 5, location: "p. 8", text: "Holds stay on the pickup shelf for seven days. You get an email or a text message as soon as a hold is ready." },
  { id: "r1", sourceId: "rooms", index: 0, location: "Booking a room", text: "Study rooms seat two to six people and can be booked up to two weeks ahead, for at most three hours a day per card." },
  { id: "r2", sourceId: "rooms", index: 1, location: "Arriving late", text: "If nobody checks in within 15 minutes of the start time, the room is released for walk-ins." },
  { id: "r3", sourceId: "rooms", index: 2, location: "Makerspace", text: "The makerspace has two 3D printers, a vinyl cutter and sewing machines. A short safety session is required before your first booking." },
  { id: "r4", sourceId: "rooms", index: 3, location: "Printing costs", text: "3D printing is charged by weight at 10 cents a gram. Paper printing is 15 cents a page in black and white and 50 cents in colour." },
  { id: "s1", sourceId: "site", index: 0, location: "/help/hours", text: "All branches open at 9 on weekdays. The central library stays open until 8 in the evening; neighbourhood branches close at 6." },
  { id: "s2", sourceId: "site", index: 1, location: "/help/holidays", text: "Every branch is closed on public holidays. On the day before a holiday, branches close two hours early." },
  { id: "s3", sourceId: "site", index: 2, location: "/help/returns", text: "The outdoor return box takes books and audiobooks at any hour. DVDs and games have to go back inside so their cases are not damaged." },
  { id: "s4", sourceId: "site", index: 3, location: "/help/ebooks", text: "E-books and e-audiobooks are lent for two weeks and return themselves on the due date, so they never run late." },
  { id: "s5", sourceId: "site", index: 4, location: "/help/interlibrary-loan", text: "Items we do not own can be requested from other libraries. Most arrive within ten days and can be kept for three weeks." },
];

export const sampleSuggestions: { question: string; sourceId: string }[] = [
  { question: "How long can I keep a DVD?", sourceId: "borrowing" },
  { question: "Can I book a study room for a whole afternoon?", sourceId: "rooms" },
  { question: "Is the library open late on Fridays?", sourceId: "site" },
];

/* ── Local retriever: plain word matching, enough for a demo ── */

const STOP = new Set("a an and are as at be by can for from has have how i if in is it its my of on or so that the their them there they this to up we what when where which who will with you your do does".split(" "));
const stem = (w: string) => w.replace(/(ing|ed|es|s)$/, "");
export const terms = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w))
    .map(stem);

/**
 * Scores every chunk against the query: similarity is the share of query terms a chunk contains (with a small bonus
 * when hybrid keyword search is on); relevance weighs each matched term by how rare it is and slightly favours early
 * matches, the way a reranker favours the passage that actually answers the question.
 */
export function localRetrieve(query: string, chunks: KnowledgeChunk[], settings: SearchSettings, searchable: Set<string>): RetrievalHit[] {
  const q = [...new Set(terms(query))];
  if (!q.length) return [];
  const pool = chunks.filter((c) => searchable.has(c.sourceId));
  const bags = new Map(pool.map((c) => [c.id, terms(c.text)]));
  // Rare words count for more with the reranker (inverse document frequency).
  const idf = new Map(q.map((t) => [t, Math.log(1 + pool.length / Math.max(1, pool.filter((c) => bags.get(c.id)!.includes(t)).length))]));
  const idfTotal = q.reduce((n, t) => n + idf.get(t)!, 0) || 1;
  return pool
    .map((c) => {
      const words = bags.get(c.id)!;
      const hits = q.filter((t) => words.includes(t));
      const share = hits.length / q.length;
      const weight = hits.reduce((n, t) => n + idf.get(t)!, 0) / idfTotal;
      const firstHit = hits.length ? Math.min(...hits.map((t) => words.indexOf(t))) / Math.max(1, words.length) : 1;
      const similarity = Math.min(0.97, 0.22 + share * 0.62 + (settings.hybrid ? hits.length * 0.025 : 0) + (c.index % 3) * 0.012);
      const relevance = Math.min(0.99, 0.12 + weight * 0.85 + (1 - firstHit) * 0.03);
      const siblings = pool.filter((x) => x.sourceId === c.sourceId).sort((a, b) => a.index - b.index);
      const at = siblings.findIndex((x) => x.id === c.id);
      const chunk: RetrievalHit = { id: c.id, sourceId: c.sourceId, text: c.text, location: c.location, similarity: +similarity.toFixed(3), relevance: +relevance.toFixed(3), before: siblings[at - 1]?.text, after: siblings[at + 1]?.text };
      return hits.length ? chunk : null;
    })
    .filter((r): r is RetrievalHit => r !== null);
}

/* ── Ingestion stepper ── */

/** How long each step takes for a source of `pages` pages, in ms. */
export const stepMs = (step: IngestStep, pages: number) => ({ parse: 700 + pages * 18, chunk: 600 + pages * 14, embed: 1100 + pages * 36, index: 500 })[step];

/** Advances one source by dt. Counts climb with the step: pages while parsing, chunks while chunking, tokens while embedding. */
export function advanceSource(s: KnowledgeSource, dt: number, target: { pages: number; chunks: number; tokens: number }, failAt?: { step: IngestStep; at: number; error: string }): KnowledgeSource {
  if (s.status === "indexed" || s.status === "failed") return s;
  const step: IngestStep = s.status === "queued" ? "parse" : s.status;
  const p = Math.min(1, (s.progress ?? 0) + dt / stepMs(step, target.pages));
  if (failAt && failAt.step === step && p >= failAt.at) return { ...s, status: "failed", failedStep: step, progress: failAt.at, error: failAt.error };
  const next: KnowledgeSource = { ...s, status: step, progress: p };
  if (step === "parse") next.pages = Math.round(target.pages * p);
  if (step === "chunk") next.chunks = Math.round(target.chunks * p);
  if (step === "embed") next.tokens = Math.round(target.tokens * p);
  if (p < 1) return next;
  const i = STEPS.indexOf(step);
  return i === STEPS.length - 1 ? { ...next, status: "indexed", progress: undefined, pages: target.pages, chunks: target.chunks, tokens: target.tokens } : { ...next, status: STEPS[i + 1]!, progress: 0 };
}

/** Overall progress of a source, 0 to 1. */
export function overall(s: KnowledgeSource): number {
  if (s.status === "indexed") return 1;
  if (s.status === "queued") return 0;
  const step = s.status === "failed" ? (s.failedStep ?? "parse") : s.status;
  return (STEPS.indexOf(step) + (s.progress ?? 0)) / STEPS.length;
}

/** Sample sources the Add source menu creates in the simulation, one per kind. */
export const ADDABLE: Record<Exclude<SourceKind, "file">, { name: string; target: { pages: number; chunks: number; tokens: number }; failAt?: { step: IngestStep; at: number; error: string }; chunks: Omit<KnowledgeChunk, "sourceId">[] }> = {
  pdf: {
    name: "Volunteer handbook.pdf",
    target: { pages: 14, chunks: 40, tokens: 16800 },
    chunks: [{ id: "v1", index: 0, location: "p. 2", text: "Volunteers can help with homework club, shelving and the seed library. Every volunteer needs a background check before their first shift." }],
  },
  page: {
    name: "Accessibility services",
    target: { pages: 3, chunks: 9, tokens: 3600 },
    chunks: [{ id: "a1", index: 0, location: "At the desk", text: "Large-print books, magnifiers and a hearing loop are available at every branch. Home delivery is free for members who cannot visit." }],
  },
  doc: {
    name: "Seed library guide",
    target: { pages: 6, chunks: 17, tokens: 7100 },
    failAt: { step: "chunk", at: 0.6, error: "The chunker timed out on a table on page 4." },
    chunks: [{ id: "g1", index: 0, location: "Borrowing seeds", text: "Take up to three seed packets a month. Return seeds from your harvest in the autumn if you can, but there is no penalty if you do not." }],
  },
  web: {
    name: "events.library.example",
    target: { pages: 22, chunks: 64, tokens: 25300 },
    chunks: [{ id: "e1", index: 0, location: "/events/story-time", text: "Story time for toddlers is on Tuesday and Thursday mornings at 10 at every branch. No booking is needed." }],
  },
};
