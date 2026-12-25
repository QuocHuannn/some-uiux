import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "lead-scoring",
  title: "Lead Scoring",
  description:
    "A short queue of new leads with the best fits on top. Every row shows the company, the person and their role, a ring with the model's fit score coloured by band, and one line saying why it scored that way. Switch between best fit and latest and the rows glide into their new order. Open a row to see the signals behind the score, each factor's bar with its value, and a button that sends the lead on, to a pipeline as a deal or to a nurture sequence, with a spinner, a done line and Retry when the send fails. A rescore button marks every ring as working and lets the new scores count into place.",
  section: "Blocks",
  category: "CRM",
  usedFor: ["A sales inbox ranked by fit", "Explaining why a lead scored as it did", "Handing qualified leads to a pipeline or sequence", "Trial and sign-up triage"],
  examples: [
    { title: "Lead Scoring", controls: [], registry: ["lead-scoring"] },
    { title: "Your own queue", controls: [], registry: ["lead-scoring"] },
    { title: "Edge cases", controls: ["Case", "Long, bare, scoring and cold leads No leads"], registry: ["lead-scoring", "segmented-control"] },
  ],
  registry: ["lead-scoring"],
  props: [
    {
      rows: [
        { name: "leads", type: "Lead[]", default: "five sample leads", description: "Newest first: { id, name, title, company, mark?, arrived, reason, signals?, breakdown?, score?, pending?, sentTo? }. signals are { icon?, label } chips; breakdown holds { id, label, value, weight } factors whose weighted average is the score unless score is set; pending turns the ring while a new score is on its way; sentTo lists destination ids the lead already reached." },
        { name: "title", type: "string", default: '"New leads"', description: "Card heading." },
        { name: "description", type: "ReactNode", default: "the lead count and the model", description: "Line under the heading." },
        { name: "sort / defaultSort / onSortChange", type: '"score" | "newest"', default: '"newest" while the intro plays, else "score"', description: "Best fit first or the given order. Every change glides the rows to their new places." },
        { name: "destinations", type: "LeadDestination[]", default: "for the sample, Pipeline and Nurture", description: "{ id, label, action?, doneLabel? }. The first is preselected; with one entry the picker is hidden." },
        { name: "onSend", type: "(lead, destinationId, signal) => Promise<void>", description: "Sends the lead from your server. Resolve for the done line, reject for the message with Retry. Unmount aborts signal. Left out, sends are simulated and announced as such." },
        { name: "onRescore", type: "() => void", description: "Shows the rescore button. Mark leads pending while your job runs, then pass the new scores. The sample rescores on its own." },
        { name: "autoPlay", type: "boolean", default: "true for the sample leads", description: "Plays once when the card is first seen: scores count up, the list sorts by fit, the top lead opens and is sent. Any press or key inside the card stops it; reduced motion skips it." },
        { name: "defaultExpandedId", type: "string | null", default: "null", description: "The lead open on first render. One lead is open at a time." },
        { name: "model", type: "{ name; mark? }", default: 'for the sample, { name: "Lumen 4 Pro" }', description: "Named in the default description." },
        { name: "className", type: "string", description: "Applied to the card, which fits 360px to 640px." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of leads or destinations is given. Pass one, and what is missing is left out." },
      ],
    },
    {
      title: "Helpers",
      rows: [
        { name: "scoreOf(lead)", type: "number", description: "The score the card shows: score, or the weighted breakdown, rounded to 0..100." },
        { name: "bandOf(score)", type: '"hot" | "warm" | "cold"', description: "70 and up is hot, 40 and up warm, below that cold; the same thresholds as Lead Score." },
        { name: "sortLeads(leads, sort)", type: "Lead[]", description: "The display order, for a list view that must match the card." },
      ],
    },
  ],
  handles: [
    "Glides rows to their new order on a sort or score change with useFlip, moving position only so text is never scaled",
    "Counts each ring and its number together from the value on screen to the new one, written straight to the DOM without re-rendering",
    "Opens one row at a time in place and grows the factor bars with a short stagger",
    "Tracks sends per lead and destination, each with its own abort, and keeps the send button focusable when it is done",
    "Moves focus between rows with the arrow keys, Home and End",
    "Announces sends, failures, sort changes and rescoring in a polite live region",
  ],
  states: [
    { state: "Score lands", moves: "The ring's arc and the digits count up together", timing: "640ms ease-out, 80ms stagger in the intro" },
    { state: "Re-sort", moves: "Each row glides to its new place", timing: "410ms glide curve" },
    { state: "Open", moves: "The details unfold, then the factor bars grow from the left", timing: "410ms; 420ms with 30ms stagger" },
    { state: "Scoring", moves: "The ring becomes a turning arc and the reason shimmers", timing: "1.4s per turn" },
    { state: "Sent or failed", moves: "The status line and the time slot swap in place", timing: "180ms" },
    { state: "Reduced motion", moves: "No intro, counting, gliding or spinning; every end state is kept", timing: "0ms" },
  ],
  worksWith: [
    { slug: "lead-score", title: "Lead Score", note: "Explains one lead in depth, with its trend and a model's take on what changed." },
    { slug: "call-insights", title: "Call Insights", note: "Picks up once the first call with a hot lead is on record." },
    { slug: "enrich-column", title: "Enrich Column", note: "Fills in company data that the scores depend on." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Rows are buttons that report whether they are open (aria-expanded) and which panel they control (aria-controls). Their names carry the name, role, company, score, band, reason and where the lead was sent. The ring is decorative; the factor list is labelled with the score and each factor reads its weight. The destination picker is a radio group, and the done and error lines pair an icon with words.",
      ],
    },
    {
      title: "Feeding it",
      paragraphs: [
        "Five to twenty leads read well; every row is rendered. Derive the score from the factors so the ring always matches the bars, and keep the reason to one line of evidence such as team size, budget or recent activity. Send from your server: never call a CRM with secret keys from the browser.",
      ],
    },
  ],
  whenToUse: [
    "Ranking new leads, trials or sign-ups by a model's fit score, with the reason and a handoff in the same place.",
    "Showing sales why a lead is on top before they spend time on it.",
  ],
  whenNotToUse: [
    "One lead's score with its history and a request to explain a change: use [Lead Score](/docs/lead-score).",
    "Long lists that need filters, bulk actions or extra columns: a data table fits better.",
    "Filling missing company data across a table: use [Enrich Column](/docs/enrich-column).",
  ],
};

export default meta;
