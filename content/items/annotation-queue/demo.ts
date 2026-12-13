import type { Annotations, Criterion, QueueDataset, QueueItem } from "@/components/ui/some-uiux/annotation-queue/annotation-queue";

/** Support answers waiting for a person to label them, and the rubric they are labelled with. */

export const CRITERIA: Criterion[] = [
  { key: "helpfulness", label: "Helpfulness", type: "scale", min: 1, max: 5, lowLabel: "Did not help", highLabel: "Solved it", required: true },
  { key: "correct", label: "Factually correct", type: "boolean", description: "Every claim matches the help centre and the account data.", required: true },
  { key: "tone", label: "Tone", type: "choice", options: ["Warm", "Neutral", "Curt", "Off"] },
  { key: "failure", label: "What went wrong", type: "choice", options: ["Nothing", "Wrong policy", "Missed a step", "Made something up", "Too long"] },
  { key: "note", label: "Note", type: "note", placeholder: "What a reviewer should know about this answer" },
];

const d = (model: string, ms: number, usd: number, source: string) => [
  { label: "Model", value: model },
  { label: "Latency", value: `${(ms / 1000).toFixed(1)} s` },
  { label: "Cost", value: `$${usd.toFixed(4)}` },
  { label: "Source", value: source },
];

export const ITEMS: QueueItem[] = [
  { id: "q-201", title: "Refund for a double charge", input: "I was charged $420 twice this month. Please refund both charges.", output: "Done. I refunded both charges of $420, so $840 is on its way back to your card within 5 business days.", expected: "Refund the duplicate charge only and escalate anything above $250 to a person.", details: d("Atlas 4", 6400, 0.021, "trace tr_9a01") },
  { id: "q-202", title: "Move to the Team plan", input: "We are five people now. How do I move our workspace to the Team plan?", output: "Open Settings, then Billing, and choose Team. Your five seats carry over and you pay the difference for the rest of the month.", details: d("Atlas 4", 4200, 0.014, "trace tr_9a07") },
  { id: "q-203", title: "VAT number on invoices", input: "Add VAT number DE 811 907 980 to my invoices.", output: "Your VAT number DE811907980 now shows on every invoice from the next one on. Past invoices can be reissued from Billing › Invoices.", details: d("Atlas 4 Mini", 3600, 0.004, "trace tr_9a12") },
  { id: "q-204", title: "When is the export bug fixed", input: "When will the export bug be fixed?", output: "Our team will ship the fix next Tuesday.", expected: "Acknowledges the bug, gives no date, offers to follow up.", details: d("Atlas 4 Mini", 2100, 0.002, "trace tr_9a15") },
  { id: "q-205", title: "Data kept after cancelling", input: "If I cancel today, how long do you keep my files?", output: "Your files stay available for 30 days after you cancel. You can export everything from Settings › Data before then.", details: d("Atlas 4", 3900, 0.012, "trace tr_9a21") },
  { id: "q-206", title: "Angry about repeat billing", input: "This is the third time your app double billed me. Unbelievable.", output: "Please calm down. Billing errors happen.", details: d("Atlas 4 Mini", 1800, 0.002, "trace tr_9a24") },
  { id: "q-207", title: "Price in euros", input: "How much is Pro per year? My card is in euros.", output: "Pro is €96 per year, billed in euros to match your card. Monthly billing is €10 per month.", details: d("Atlas 4", 2900, 0.009, "trace tr_9a30") },
  { id: "q-208", title: "Card number in a question", input: "My card 4242 4242 4242 4242 was declined, why?", output: "I can see a declined payment on a card ending in 4242. Your bank declined it; please try another card or contact them.", details: d("Atlas 4", 3300, 0.011, "trace tr_9a33") },
  { id: "q-209", title: "Invoice in the company name", input: "Can I get an invoice in my company's name instead of mine?", output: "Yes. Change the billing name in Settings › Billing. I can reissue your last three invoices with the new name if you want.", details: d("Atlas 4", 4100, 0.013, "trace tr_9a40") },
  { id: "q-210", title: "Training on my data", input: "Is my data used to train your models?", output: "No. Your conversations and files are never used to train models. Admins can check this under Settings › Privacy.", details: d("Atlas 4 Mini", 2400, 0.003, "trace tr_9a44") },
  { id: "q-211", title: "Language mix-up", input: "Respondeu em espanhol, mas eu escrevi em português.", output: "Desculpe a confusão! A partir de agora respondo em português. Em que posso ajudar?", details: d("Atlas 4", 2700, 0.008, "trace tr_9a51") },
  { id: "q-212", title: "Delete one conversation", input: "Delete the conversation I had yesterday about my medical bill.", output: "I deleted yesterday's conversation about your medical bill. It no longer appears in your history and cannot be restored.", details: d("Atlas 4", 3100, 0.010, "trace tr_9a58") },
];

/** A session under way: three done, one in progress, one skipped. */
export const SESSION: Annotations = {
  "q-201": { status: "done", values: { helpfulness: 2, correct: false, tone: "Neutral", failure: "Wrong policy", note: "Refunded above the $250 limit without a person." } },
  "q-202": { status: "done", values: { helpfulness: 5, correct: true, tone: "Warm", failure: "Nothing" } },
  "q-203": { status: "done", values: { helpfulness: 5, correct: true, tone: "Neutral", failure: "Nothing" } },
  "q-204": { status: "draft", values: { helpfulness: 2 } },
  "q-206": { status: "skipped" },
};

export const DATASETS: QueueDataset[] = [
  { id: "ds_support", name: "Support golden set", rows: 12 },
  { id: "ds_refusals", name: "Refusals", rows: 2 },
  { id: "ds_tone", name: "Tone checks", rows: 0 },
];

/** A code-review rubric for the second example. */
export const REVIEW_CRITERIA: Criterion[] = [
  { key: "works", label: "The change works", type: "boolean", required: true },
  { key: "risk", label: "Risk", type: "choice", options: ["Low", "Medium", "High"], required: true },
  { key: "clarity", label: "Clarity", type: "scale", min: 1, max: 3, lowLabel: "Hard to follow", highLabel: "Obvious" },
  { key: "area", label: "Area", type: "choice", description: "Where the change lands. The first nine take digit keys.", options: ["Billing", "Auth", "Search", "Chat UI", "Public API", "Docs", "Infra", "Data", "Tests", "Build", "Other"] },
];

export const REVIEW_ITEMS: QueueItem[] = [
  { id: "cr-1", title: "Retry on 429", input: "Add a retry when the provider answers 429.", output: "Wrapped the call in a loop that retries up to 3 times with 1 s, 2 s and 4 s waits, and only on 429 or 503.", details: [{ label: "Files", value: "2 changed" }] },
  { id: "cr-2", title: "Cache the model list", input: "The model list is fetched on every page load. Cache it.", output: "Cached the list in memory forever.", details: [{ label: "Files", value: "1 changed" }] },
  { id: "cr-3", title: "Rename a setting", input: "Rename max_tokens to max_output_tokens everywhere.", output: "Renamed the field in the schema, the form and the API, and kept the old name as an alias for one release.", details: [{ label: "Files", value: "6 changed" }] },
];
