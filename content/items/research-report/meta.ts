import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "research-report",
  title: "Research Report",
  description: "A long research task an agent runs in the reply, shown as the report it is writing: each section waits, is being written or is done with its source count, a finished section opens to its preview and sources, the bar counts what is in, Stop interrupts, and Open report hands over the result.",
  section: "Blocks",
  category: "Answer cards",
  usedFor: ["Deep research that takes minutes", "A market, vendor or technical review", "Any long task that produces a document in parts", "A finished report in a past turn"],
  examples: [
    { title: "Research Report", controls: ["Outcome", "Finishes, Fails"], registry: ["research-report"] },
    { title: "Finished, with sources", controls: [], registry: ["research-report"] },
  ],
  registry: ["research-report"],
  props: [
    {
      rows: [
        { name: "titlerequired", type: "ReactNode", default: "required", description: "What is being researched. Names the card." },
        { name: "sectionsrequired", type: "ReportSection[]", default: "required", description: "{ id, heading, state, sources?, preview?, sourceList? }. state is pending, writing, done or error." },
        { name: "description", type: "ReactNode", description: "What was asked, under the title." },
        { name: "status", type: '"running" | "done" | "stopped" | "error"', default: "done when every section is", description: "The run as a whole: the badge in the corner, the buttons in the footer and the live announcement follow it." },
        { name: "sourcesRead", type: "number", default: "the sum over the sections", description: "The count next to the bar." },
        { name: "meta", type: "ReactNode", description: "Small text at the start of the footer: time left, time taken." },
        { name: "onStop", type: "() => void | Promise<unknown>", description: "Shows Stop while running. A promise shows Stopping until it settles; a rejection shows the reason." },
        { name: "onOpen / openLabel", type: "() => void / string", default: '"Open report"', description: "The primary action once the report is done." },
        { name: "onRetry", type: "() => void", description: "Shows Try again after an error, Resume after a stop." },
        { name: "error", type: "ReactNode", default: '"The research stopped with an error."', description: "Shown under the sections when status is error." },
        { name: "disabled", type: "boolean", description: "No buttons: a report in a past turn. Sections still open." },
      ],
    },
  ],
  handles: [
    "Shows each section's state as an icon and, for screen readers, a word: Waiting, Writing, Done or Failed.",
    "Counts finished sections on a progress bar with the sources read beside it.",
    "Opens a finished section to its preview and source links (a disclosure button with aria-expanded); links are checked by safeHref and say they open a new tab.",
    "Says politely when a section finishes and when the report is ready, failed or stopped, once each.",
    "Offers Stop while running (with a Stopping state), Resume or Try again after, and Open report when done.",
  ],
  states: [
    { state: "Writing", moves: "The section's spinner turns", timing: "Continuous; still with reduced motion" },
    { state: "Section done", moves: "Check appears, the bar grows", timing: "280ms, ease-out" },
    { state: "Open a section", moves: "The preview folds open, the chevron turns", timing: "180ms, ease-out" },
    { state: "Reduced motion", moves: "Spinners stop, the bar and folds jump", timing: "0ms" },
  ],
  worksWith: [
    { slug: "ai-answer", title: "AI Answer", note: "The written answer once the report is in." },
    { slug: "agent-plan", title: "Agent Plan", note: "A plan of steps rather than sections of a document." },
    { slug: "citations", title: "Citations", note: "The full list of sources behind the report." },
  ],
  notes: [],
  whenToUse: [
    "An agent works for minutes on a document and the person should see it take shape and be able to stop it.",
  ],
  whenNotToUse: [
    "Steps of a task that are not parts of a document: use [Agent Plan](/docs/agent-plan).",
    "A short answer with sources: use [AI Answer](/docs/ai-answer).",
  ],
};

export default meta;
