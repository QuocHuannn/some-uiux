/** Events, turns and the scripted sample run for Research Run. Every source and figure in the sample is invented. */

export interface ResearchSource {
  id: string;
  title: string;
  /** Shown under the title and used for the letter mark. */
  domain: string;
  url?: string;
  snippet?: string;
  date?: string;
}

export type ResearchEvent =
  | { type: "plan"; queries: string[] }
  | { type: "searched"; query: number; results: number }
  | { type: "source"; source: ResearchSource; query?: number }
  | { type: "read"; id: string; progress: number }
  | { type: "text"; delta: string }
  | { type: "followUps"; questions: string[] }
  | { type: "done" };

export interface ResearchQuery {
  text: string;
  /** Result count once the search came back. */
  results?: number;
}

export interface ResearchTurn {
  id: string;
  question: string;
  queries: ResearchQuery[];
  /** In arrival order; [n] in the answer cites sources[n - 1]. */
  sources: (ResearchSource & { query?: number; progress: number })[];
  /** The answer markdown received so far. */
  answer: string;
  followUps: string[];
  status: "running" | "done" | "stopped" | "error";
  error?: string;
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

interface Script {
  queries: string[];
  results: number[];
  sources: (ResearchSource & { query: number })[];
  answer: string;
  followUps: string[];
}

export const SAMPLE_QUESTION = "How do public libraries decide which books to take off the shelves?";

export const SAMPLE_SUGGESTIONS = [SAMPLE_QUESTION, "Why do some trains run late in very hot weather?", "What makes a good first programming language for kids?"];

const WEEDING: Script = {
  queries: ["library weeding criteria circulation", "collection review schedule public library", "condition and accuracy rules for withdrawal", "what happens to withdrawn library books"],
  results: [14, 9, 11, 8],
  sources: [
    { id: "w1", query: 0, title: "Weeding without guilt: a working guide", domain: "shelfnotes.example", url: "https://shelfnotes.example/weeding-guide", snippet: "Most branches pair a last-borrowed date with the book's condition before anything leaves the shelf.", date: "2026-03" },
    { id: "w2", query: 0, title: "Circulation data in collection decisions", domain: "libraryquarterly.example", url: "https://libraryquarterly.example/circulation", snippet: "Adult nonfiction that has not gone out in three to five years is the usual first candidate.", date: "2025-11" },
    { id: "w3", query: 1, title: "Annual review calendar for a mid-size system", domain: "cityreads.example", url: "https://cityreads.example/review-calendar", snippet: "Each section is reviewed once a year, a few shelves at a time, so no area is emptied at once.", date: "2026-01" },
    { id: "w4", query: 2, title: "When information goes stale: health and law", domain: "refdesk.example", url: "https://refdesk.example/stale", snippet: "Medical, legal and technology titles are checked for accuracy first, often after only a few years.", date: "2026-05" },
    { id: "w5", query: 2, title: "Damaged, worn or missing pages", domain: "shelfnotes.example", url: "https://shelfnotes.example/condition", snippet: "Mould, loose bindings and missing pages remove a book regardless of how popular it is.", date: "2025-09" },
    { id: "w6", query: 3, title: "Second lives for withdrawn books", domain: "friendsofthelibrary.example", url: "https://friendsofthelibrary.example/second-lives", snippet: "Most withdrawn books go to book sales, schools or charities; only unusable copies are recycled.", date: "2026-02" },
  ],
  answer: [
    "Libraries remove books on a schedule, not on a whim, and the call usually rests on three things: how often a book is borrowed, whether it is still accurate, and what shape it is in.[1]",
    "",
    "### How a title gets picked",
    "- **Use:** adult nonfiction that has not been borrowed in three to five years is the first group staff look at.[2]",
    "- **Accuracy:** health, law and technology books are checked first, because outdated advice can do harm.[4]",
    "- **Condition:** mould, broken spines or missing pages take a book out even if it is popular.[5]",
    "",
    "### When it happens",
    "Most systems review every section once a year, a few shelves at a time, so the collection never looks stripped.[3] Staff also keep local history and the only copy of a title in the region, even when nobody borrows it.[1]",
    "",
    "### Where the books go",
    "Very few are thrown away. Withdrawn copies are usually sold at friends-of-the-library sales or given to schools and charities, and only damaged copies are recycled.[6]",
  ].join("\n"),
  followUps: ["How do libraries choose which new books to buy?", "Can readers ask to keep a book on the shelf?", "Do e-books get weeded too?"],
};

/** A shorter run for any other question: the preview cannot research for real, so it says so in the answer. */
function generic(question: string): Script {
  const topic = question.replace(/[?.!]+$/, "").slice(0, 60);
  return {
    queries: [`${topic.toLowerCase()} overview`, `${topic.toLowerCase()} expert view`],
    results: [7, 5],
    sources: [
      { id: "g1", query: 0, title: "An overview written for this preview", domain: "sample-notes.example", snippet: "A made-up source so the citation chips have something to point at." },
      { id: "g2", query: 0, title: "A second invented reference", domain: "sample-notes.example", snippet: "Also invented." },
      { id: "g3", query: 1, title: "A practitioner's take, also invented", domain: "fieldguide.example", snippet: "Invented for the demo." },
    ],
    answer: [
      "This preview runs a scripted search, so it cannot look into that question for real.[1] Connect onAsk to your search and model pipeline and the plan, the sources and this answer will come from there instead.[2]",
      "",
      "- Sources arrive first and are numbered in the order they come in.[3]",
      "- Each [n] in the text cites the nth source of the turn.",
    ].join("\n"),
    followUps: ["How do public libraries decide which books to take off the shelves?"],
  };
}

const CHUNK = /\S+\s*/g;

/** The built-in pipeline: plans, searches, reads and writes on a timer, and stops when the signal aborts. */
export async function* scriptedResearch(question: string, _history: ResearchTurn[], signal: AbortSignal): AsyncGenerator<ResearchEvent> {
  const s = question.trim().toLowerCase() === SAMPLE_QUESTION.toLowerCase() ? WEEDING : generic(question);
  await wait(500, signal);
  yield { type: "plan", queries: s.queries };
  for (let q = 0; q < s.queries.length; q++) {
    await wait(380, signal);
    yield { type: "searched", query: q, results: s.results[q] };
    for (const src of s.sources.filter((x) => x.query === q)) {
      await wait(140, signal);
      const { query, ...source } = src;
      yield { type: "source", source, query };
    }
  }
  // Reading: progress for every source, a little out of step.
  for (let step = 1; step <= 5; step++) {
    await wait(220, signal);
    for (let k = 0; k < s.sources.length; k++) yield { type: "read", id: s.sources[k].id, progress: Math.min(1, (step + (k % 3) * 0.5) / 5) };
  }
  for (const src of s.sources) yield { type: "read", id: src.id, progress: 1 };
  await wait(400, signal);
  // The answer in uneven bursts, as a model would send it.
  const words = s.answer.match(CHUNK) ?? [];
  for (let at = 0; at < words.length; ) {
    const n = 2 + ((at * 7) % 5);
    yield { type: "text", delta: words.slice(at, at + n).join("") };
    at += n;
    await wait(45 + ((at * 13) % 40), signal);
  }
  yield { type: "followUps", questions: s.followUps };
  yield { type: "done" };
}
