import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "knowledge-base",
  title: "Knowledge Base",
  description:
    "The admin card behind a retrieval assistant. Sources (PDFs, wiki pages, documents, website crawls and dropped files) go through four steps, parse, chunk, embed and index, on a segmented bar while their page, chunk and token counts climb; a source that fails says why and offers Retry, or Remove when retrying cannot help. The second view tries a question: the top chunks come back with their source, place, matched words and a score, a reranker switch reorders them in place, marking how many places each one moved, and any result opens between the chunks before and after it. Chunking, result count, hybrid search, the reranker and the model are tuned in a settings popover, which prompts for a fresh index only when one is needed.",
  section: "Blocks",
  category: "Agents",
  usedFor: ["Admin screens for a support or help-desk assistant", "Tuning chunking, hybrid search and reranking against real questions", "Tracing an answer back to the passage it came from", "Onboarding that shows how retrieval works on your own documents"],
  examples: [
    { title: "Knowledge Base", controls: ["Opens on", "Sources Questions", "Demo", "Reset the card"], registry: ["knowledge-base", "segmented-control", "button"] },
    { title: "Your own retriever", controls: ["Next search", "Fails once Answers", "Last callback"], registry: ["knowledge-base", "segmented-control"] },
  ],
  registry: ["knowledge-base"],
  props: [
    {
      rows: [
        { name: "title", type: "string", default: '"Knowledge base"', description: "Card heading; also names the section." },
        { name: "sources", type: "KnowledgeSource[]", description: "{ id, name, kind, pages, chunks, tokens, status, progress?, failedStep?, error?, permanent? }. kind is pdf, page, doc, web or file; While a source works, status names its step (queued, then parse, chunk, embed, index) and progress runs 0 to 1 within it; it ends as indexed or failed. permanent turns Retry into Remove. Without any data the demo runs." },
        { name: "chunks", type: "KnowledgeChunk[]", description: "{ id, sourceId, index, location, text } for the built-in retriever when onSearch is not set. index is the chunk's position inside its source, which is how neighbours are found." },
        { name: "settings / defaultSettings / onSettingsChange", type: "SearchSettings", default: "dense-small model, 400-token chunks, 40 overlap, top 5, hybrid on, rerank off", description: "Any change reports back, the Rerank switch over the results included; overlap can never exceed half a chunk." },
        { name: "embeddingModels", type: "{ value, label }[]", default: "three generic sample models", description: "Choices for the model picker; the label up to its first comma is what the summary line shows." },
        { name: "suggestions", type: "string[]", description: "Questions offered before the first search. The demo offers one per indexed source, so a new one shows up when a source finishes." },
        { name: "onSearch", type: "(query, settings) => Promise<RetrievalHit[]> | RetrievalHit[]", description: "Return RetrievalHit objects with scores from 0 to 1 and more of them than top k, so reranking can promote one that missed the cut. The card sorts by similarity, or by relevance with Rerank on, and keeps the top k. Throwing shows the message with Try again." },
        { name: "onAddSource", type: "(request: { kind, file? }) => void", description: "Fires from the Add source menu and for every file dropped or picked; in the demo a matching sample source joins the list and runs the pipeline." },
        { name: "onRetrySource / onRemoveSource", type: "(id) => void", description: "Retry resumes a failed source from the step that failed; Remove shows for failures marked permanent." },
        { name: "onReindex", type: "(settings) => void", description: "From the prompt that appears in settings once chunk size, overlap or the model changed. Questions are answered from the old index until every source has been rebuilt." },
        { name: "defaultView", type: '"sources" | "retrieval"', default: '"sources"', description: "The view shown first." },
        { name: "className", type: "string", description: "On the root section, up to 720px wide." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of sources, chunks, embeddingModels or suggestions is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "The four pipeline segments fill from one frame clock that only runs while something ingests, on screen and in a visible tab; the meta line crossfades when the step changes",
    "A newly added source appears first, sliding in; a failure turns its segment red and writes the reason out in full",
    "With Rerank switched on the list waits a beat, then every result glides to its new place while the score bar and number roll to the reranker's value and an arrow with the distance fades in",
    "Opening a result grows it from two lines to the whole chunk with the previous and next chunks around it",
    "Query words found in a chunk use mark elements, so the highlight is real markup and not just colour",
    "The settings popover changes settings live and asks for a re-index only when the index itself would change",
    "Under 560px of card width the bar sits beneath each source and the step names go; below 440px the indexing summary next to the view switch hides",
  ],
  states: [
    { state: "Ingesting", moves: "Segments fill; counts climb; meta crossfades per step", timing: "frame clock, 180ms swap" },
    { state: "Indexed", moves: "Check; full grey segments", timing: "static" },
    { state: "Failed", moves: "Red segment, reason in text, Retry or Remove", timing: "300ms tint" },
    { state: "Searching", moves: "Results dim; Search button spins", timing: "200ms" },
    { state: "Reranking", moves: "Short wait, then rows glide and scores roll", timing: "650ms, glide 410ms, 500ms roll" },
    { state: "Result open", moves: "Neighbours fold in around the chunk", timing: "260ms" },
    { state: "Search failed", moves: "Alert with the reason and Try again", timing: "static" },
    { state: "Reduced motion", moves: "No glide, roll or fades; reranking is immediate; ingestion still advances", timing: "0ms" },
  ],
  worksWith: [
    { slug: "knowledge-sources", title: "Knowledge Sources", note: "A compact source list with sync times and connectors." },
    { slug: "retrieval-chunks", title: "Retrieval Chunks", note: "What one real query retrieved, shown inside an answer." },
    { slug: "research-run", title: "Research Run", note: "Where retrieved passages turn into a written, cited answer." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every bar is a progressbar: its value is the overall percent and its value text names the step (Embed, step 3 of 4) or where it failed. Nothing depends on colour: a finished source has a check with hidden text, a broken one an alert glyph next to the written reason, and a working one its step name and percent.",
        "The view switch is a tablist; the hidden panel is inert. Results open and close as buttons (aria-expanded, aria-controls) named with rank, source, score and, after reranking, how far they moved (up 2, was 3).",
        "Focus never drops: Retry moves it to the source row, Remove to the next row (or Add source when none is left), a suggestion and the clear button to the question field, and Re-index closes the popover back onto its trigger. A polite region announces searches, reranking, failures and the sources the reader added; sample sources finish quietly.",
      ],
    },
    {
      title: "Scores",
      paragraphs: [
        "Keep every score in the 0 to 1 range, converting cosine similarity or reranker logits before you return them. Return before and after (or an index with the chunks prop) so a result can be read in context. location is free text, such as a page, a heading or a path.",
      ],
    },
  ],
  whenToUse: ["Teams load documents, follow their indexing and test what a real question brings back, all in one place.", "Tuning retrieval settings with real questions instead of a diagram."],
  whenNotToUse: [
    "A light list of connected sources with sync status: use [Knowledge Sources](/docs/knowledge-sources).",
    "Showing the passages behind one answer in a chat: use [Retrieval Chunks](/docs/retrieval-chunks).",
    "What an agent remembers about a person or project: use [Agent Memory](/docs/agent-memory).",
  ],
};

export default meta;
