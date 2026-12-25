import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ai-search-bar",
  title: "AI Search Bar",
  description:
    "Search and a short answer in one card. Results arrive with each keystroke, grouped by kind and with the typed words marked, and the arrow keys walk through them without leaving the field. The first row offers an answer: press Tab or pick it, and a few sentences stream in where the row was, each claim followed by a numbered citation. The same number appears on the result it came from, the result lights up while its citation is hovered or focused, and pressing the citation moves the selection there. An empty field shows recent searches and questions to try. Its body is fixed in height, so typing, asking and clearing never resize the card.",
  section: "Blocks",
  category: "Content",
  usedFor: ["In-app search for a support or operations tool", "Docs search that can also answer", "A search dialog with a cited answer on top", "One box over articles, records and tickets"],
  examples: [
    { title: "AI Search Bar", controls: [], registry: ["ai-search-bar"] },
    { title: "Your own search", controls: ["Failure", "Fail the next answer"], registry: ["ai-search-bar", "switch"] },
    { title: "Edge cases", controls: ["Case", "Long text, many results Nothing to suggest"], registry: ["ai-search-bar", "segmented-control"] },
  ],
  registry: ["ai-search-bar"],
  props: [
    {
      rows: [
        { name: "search", type: "(query, signal) => AiSearchResult[] | Promise<AiSearchResult[]>", default: "a sample search", description: "Results for the query, best first: { id, group, title, description?, meta?, status?, href? }. Arrays render on the same keystroke; while a returned promise is pending, the earlier rows stay and a spinner replaces the magnifier. Stop work when signal aborts. The sample searches a shipping platform's help center, orders and tickets." },
        { name: "answer", type: "(request) => AsyncIterable<AiSearchAnswerChunk> | Promise<{ sources; text }>", default: "a scripted stream for the sample; your own search has no answer row", description: "request is { query, results, signal }, with results being the rows on screen. Yield { sources: ids } first and then { text } pieces, or resolve the whole thing at once. [n] in the text cites sources[n - 1] and `backticks` mark inline code. Throw to show the message with Retry. The default is only for the sample, sends nothing and says so; without it your own search has no answer row." },
        { name: "groups", type: "AiSearchGroup[]", default: "Help center, Shipments, Tickets", description: "The sections, top to bottom: { id, label, icon?, origin? }. icon (16px) marks every row of that group, and origin, such as the system a group comes from, sits at the right end of its heading. Rows whose group is not listed are collected under Other." },
        { name: "recent", type: "string[]", default: "three sample searches", description: "History shown while nothing is typed; choosing an entry searches for it again. Each question asked or result opened is added for the session, up to three entries." },
        { name: "suggestions", type: "string[]", default: "three sample questions", description: "Questions offered while nothing is typed; choosing one sends it as a question at once." },
        { name: "model", type: "{ name; mark? }", default: 'for the sample, { name: "Lumen 4 Pro" }', description: "Named in the footer; its mark (a spark by default) sits on the answer row and the answer." },
        { name: "placeholder", type: "string", default: '"Search"', description: "Shown in the empty field." },
        { name: "autoPlay", type: "boolean", default: "true for the sample", description: "Types a search, asks, then tries a suggested question, over and over while the card is on screen and the tab is visible. A press, key or focus inside the card ends it. With reduced motion it opens on the finished answer instead." },
        { name: "onSelect", type: "(result) => void", description: "Receives the result chosen by Enter or by clicking. When absent, the card only announces a simulated open." },
        { name: "onAsk", type: "(query) => void", description: "Called with the question right before the answer starts, for analytics." },
        { name: "className", type: "string", description: "Applied to the card, which is full width up to 640px." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of search, answer, recent or suggestions is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Keeps focus in the field the whole time: the arrow keys move an active option (aria-activedescendant) that wraps at both ends and scrolls into view",
    "Paces a bursty answer stream into steady 3 to 8 word chunks every 34ms, never splitting a code span, after a short reading moment",
    "Ties citations to results by number: a badge appears on a result once its citation has streamed, and hovering or focusing the citation lights the result",
    "Grows the answer slot on a glide spring inside a fixed-height body, so the results move smoothly and the card never resizes",
    "Aborts the running search and answer whenever the query changes, the answer closes or the card unmounts",
    "Closes the answer with Escape from anywhere in the card, then clears the field on a second press",
  ],
  states: [
    { state: "Typing", moves: "Results swap in the same frame, with no animation", timing: "0ms" },
    { state: "Active row", moves: "The row's background follows the arrow keys or the pointer", timing: "80ms" },
    { state: "Empty to results", moves: "The two views crossfade inside the fixed body", timing: "160ms" },
    { state: "Asking", moves: "The answer panel replaces the row, a light band crosses the reading label, then chunks fade in", timing: "Glide spring; 140ms per chunk" },
    { state: "Cited", moves: "A number badge fades in on the source result", timing: "160ms" },
    { state: "Error", moves: "An alert icon, the message and Retry replace the text", timing: "Instant" },
    { state: "Reduced motion", moves: "No autoplay or fades; the answer appears whole once it has arrived", timing: "0ms" },
  ],
  worksWith: [
    { slug: "search-results", title: "Search Results", note: "Takes over when someone wants the full results page with facets and pages." },
    { slug: "ai-answer", title: "AI Answer", note: "Holds a longer answer when a few sentences are not enough." },
    { slug: "command-menu", title: "Command Menu", note: "Runs actions; this card finds content and answers questions." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The field is a combobox controlling two listboxes: the answer row and the results, where each section is a labelled group. Each option is named in full: title, description, status or meta, plus its citation number once cited; the badges and highlights are visual only. Statuses pair an icon with a word.",
        "The answer is a labelled region marked busy while it streams. Citations are buttons named after their source. A polite live region announces asking, the finished answer with its source count, closing, opening a result and errors, and says when the sample stands in for a real model.",
      ],
    },
    {
      title: "Writing answers",
      paragraphs: [
        "Keep an answer to two to four sentences and cite only results that were on screen; a citation to anything else keeps its number, yet no row lights up for it. Send the sources before the text so the badges can appear as the citations stream. Three to five results per group leave room in the body for both the answer and all sections.",
      ],
    },
  ],
  whenToUse: [
    "Product or docs search where people sometimes want a page and sometimes want a direct answer.",
    "Support and operations tools that search articles, records and tickets from one box.",
  ],
  whenNotToUse: [
    "A full results page with facets, counts and pages: use [Search Results](/docs/search-results).",
    "A long formatted answer with follow-ups and feedback: use [AI Answer](/docs/ai-answer).",
    "Running commands and jumping between pages: use [Command Menu](/docs/command-menu).",
  ],
};

export default meta;
