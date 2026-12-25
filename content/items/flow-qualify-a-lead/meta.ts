import type { ItemMeta } from "@/content/types";
import type { FlowSpec } from "@/app/flows/_lib/spec";

const meta: ItemMeta = {
  slug: "flow-qualify-a-lead",
  title: "Qualify a lead flow",
  description: "See why a lead scores hot, let the agent fill in the company, approve its email, and find the deal on the board. Steps: Score, Enrich, Draft email, Pipeline.",
  section: "Flows",
  category: "Growth flows",
  usedFor: ["Work a hot lead from score to deal", "Check what an agent found before it is saved", "Approve an agent's email before it goes out", "Show the deal moving on the board", "Sales assistants in a CRM"],
  examples: [
    { title: "Score", controls: ["Restart"], registry: ["flow-qualify-a-lead"] },
    { title: "Enrich", controls: ["Restart"], registry: ["flow-qualify-a-lead"] },
    { title: "Draft email", controls: ["Restart"], registry: ["flow-qualify-a-lead"] },
    { title: "Pipeline", controls: ["Restart"], registry: ["flow-qualify-a-lead"] },
  ],
  registry: ["flow-qualify-a-lead", "lead-score", "enrichment-panel", "ai-email-draft", "deal-pipeline"],
  props: [
    {
      title: "QualifyALeadFlow",
      rows: [
        { name: "lead", type: "{ name, company, email, avatar? }", description: "The person and the company being qualified: the score's subject, the record to enrich and who the email goes to." },
        { name: "score", type: "number", description: "0 to 100. 70 and up reads Hot." },
        { name: "signals", type: "LeadSignal[]", description: "The reasons, weight -100 to 100, drawn as signed bars with their source." },
        { name: "history", type: "ScorePoint[]", description: "Scores over time, oldest first: the sparkline and the trend. at is a moment, or a day alone, \"2026-11-06\"." },
        { name: "onExplain", type: "(ctx, signal) => Promise<ExplainAnswer>", description: "Draws \"Why did it change?\" on the score. Cancel aborts the signal." },
        { name: "fields", type: "EnrichmentField[]", description: "Proposals the agent already has. Leave it out and the panel opens empty with Find details." },
        { name: "onEnrich", type: "(signal) => Promise<EnrichmentField[]>", description: "Looks the company up. The signal fires on Cancel and when the screen closes." },
        { name: "onApply", type: "(changes) => void | Promise<void>", description: "Saves the accepted values. Once it resolves they join the email's facts and the way on reads Next: write the email." },
        { name: "onUndoApply", type: "() => void", description: "Undo after Apply: the values leave the email's facts. Reverting the write is yours." },
        { name: "subject", type: "string", description: "The subject of the reply. The agent may suggest another; the person can edit it." },
        { name: "thread", type: "EmailMessage[]", description: "The conversation so far, oldest first. The last message shows above the draft." },
        { name: "facts", type: "EmailFact[]", description: "What the record knows that the email might use. Applied enrichment is added to it; a fact with the same id wins." },
        { name: "onDraft", type: "(req, signal) => Promise<DraftResult>", description: "Writes the reply from tone, length, the instruction, the facts and the thread." },
        { name: "onSend", type: "(email) => Promise<void>", description: "Sends the email after the person approves it. Move the lead's deal here; when it resolves the flow offers the board." },
        { name: "agentName", type: "string", default: "\"Email agent\"", description: "The name on the approval card." },
        { name: "stages", type: "PipelineStage[]", description: "The board's columns, each with its chance to close." },
        { name: "deals", type: "Deal[]", description: "Every deal on the board. Controlled: feed back what onDealsChange sends." },
        { name: "dealId", type: "string", description: "The lead's deal: ringed on the board so it is found at a glance." },
        { name: "today", type: "string", description: "ISO date (YYYY-MM-DD). Close dates before it read overdue, within a week soon." },
        { name: "currency", type: "string", default: "\"USD\"", description: "The board's currency." },
        { name: "onMove", type: "(move) => boolean | void", description: "A drop on the board. Return false to refuse it and the deal goes back." },
        { name: "onDealOpen", type: "(deal) => void", description: "A deal card was opened." },
        { name: "onDealsChange", type: "(deals) => void", description: "The board after a move." },
        { name: "stage / defaultStage / onStageChange", type: "\"score\" | \"enrich\" | \"draft-email\" | \"pipeline\"", default: "\"score\"", description: "Controlled or uncontrolled stage. Leave `stage` out and the flow keeps its own." },
        { name: "className", type: "string", description: "Classes on the flow's column." },
      ],
    },
  ],
  handles: [],
  states: [
    { state: "Score", moves: "Lead Score shows the score with its band, trend and sparkline, the reasons as signed bars with their source, and Why did it change?. Next: enrich moves on.", timing: "until the person moves on" },
    { state: "Enrich", moves: "Enrichment Panel opens empty with Find details; the agent's lookup lands as rows with the value now, the proposal, its source and confidence to accept or reject. Apply saves the accepted ones; Skip to the email leaves the record as it is.", timing: "about as long as the lookup" },
    { state: "Draft email", moves: "AI Email Draft lists the facts it can use, applied enrichment first. Draft reply writes it; Send for approval opens the approval card and nothing goes out before Approve.", timing: "until the person approves" },
    { state: "Pipeline", moves: "Once the email is sent, Next: find the deal on the board opens Deal Pipeline with the lead's deal ringed in its new stage; it can be dragged or moved from the keyboard.", timing: "as the host moves the deal" },
  ],
  worksWith: [
    { slug: "lead-score", title: "Lead Score", note: "Why the lead is hot: the score, its trend and the signed reasons." },
    { slug: "enrichment-panel", title: "Enrichment Panel", note: "The agent's lookup of the company, checked field by field before it is saved." },
    { slug: "ai-email-draft", title: "AI Email Draft", note: "The reply drafted from the record, sent only after approval." },
    { slug: "deal-pipeline", title: "Deal Pipeline", note: "The board where the lead's deal lands." },
  ],
  notes: [
    {
      title: "Wiring",
      paragraphs: [
        "Install it with its blocks: `npx shadcn@latest add https://someuiux.ventrarocket.vn/r/flow-qualify-a-lead.json`. The flow file is yours to edit; it only moves between the blocks and keeps the facts that were applied and whether the email went out.",
        "Connect `onExplain` and `onDraft` to your model, `onEnrich` to the lookup and `onApply` to save the accepted values on the record. Applied values join `facts` for the email, so the draft can use them. In `onSend`, send the email and move the lead's deal (for example to Qualified), then feed `deals` back; pass its id as `dealId` and the board rings it. Keep `deals` in step through `onDealsChange`.",
      ],
    },
  ],
  whenToUse: ["A rep works one lead at a time and an agent does the lookups and the first draft.", "You want the score explained and the agent's findings checked before anything is saved or sent."],
  whenNotToUse: ["Leads are worked in bulk: score and route them in a table instead of one journey each.", "Nothing is sent from the CRM: stop at Enrich and show the record."],
};

export default meta;

export const flow: FlowSpec = {
  order: 13,
  domain: "growth",
  blocks: ["lead-score", "enrichment-panel", "ai-email-draft", "deal-pipeline"],
  states: ["empty", "loading", "approval", "ready", "done"],
  phone: false,
  steps: [
    { id: "score", label: "Score", hint: "Why it is hot", caption: "The score with its band and trend, the reasons as signed bars with their source, and an answer to why it moved.", state: "ready", data: ["lead", "score", "history?", "signals"], callbacks: ["onExplain(ctx, signal)"] },
    { id: "enrich", label: "Enrich", hint: "Facts to check", caption: "The agent looks the company up and proposes values with their source and confidence; only what is accepted is applied, and it joins the email's facts.", state: "empty", data: ["fields?"], callbacks: ["onEnrich(signal)", "onApply(changes)"] },
    { id: "draft-email", label: "Draft email", hint: "Approve, then send", caption: "The reply is drafted from the record, the applied facts included, and goes out only after Approve on the approval card.", state: "approval", data: ["subject", "thread?", "facts"], callbacks: ["onDraft(req, signal)", "onSend(email)"] },
    { id: "pipeline", label: "Pipeline", hint: "On the board", caption: "The sent email moved the lead's deal to Qualified, ringed on the board; drag it or move it from the keyboard as the deal goes on.", state: "done", data: ["stages", "deals", "today?"], callbacks: ["onMove(move)", "onDealOpen(deal)", "onDealsChange(deals)"] },
  ],
};
