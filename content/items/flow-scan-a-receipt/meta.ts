import type { ItemMeta } from "@/content/types";
import type { FlowSpec } from "@/app/flows/_lib/spec";

const meta: ItemMeta = {
  slug: "flow-scan-a-receipt",
  title: "Scan a receipt flow",
  description: "Photograph a receipt, let the agent read it, check the one field it is unsure of, and save it. Steps: Capture, Reading, Review, Saved.",
  section: "Flows",
  category: "Money flows",
  usedFor: ["Turn a photo into an expense", "Stream an agent's reading", "Check the field the agent is unsure of", "Land a new expense in the list", "Camera-first capture on a phone"],
  examples: [
    { title: "Capture", controls: ["Restart"], registry: ["flow-scan-a-receipt"] },
    { title: "Reading", controls: ["Restart"], registry: ["flow-scan-a-receipt"] },
    { title: "Review", controls: ["Restart"], registry: ["flow-scan-a-receipt"] },
    { title: "Saved", controls: ["Restart"], registry: ["flow-scan-a-receipt"] },
  ],
  registry: ["flow-scan-a-receipt", "receipt-capture", "transactions-list"],
  props: [
    {
      title: "ScanAReceiptFlow",
      rows: [
        { name: "read", type: "(source, signal) => AsyncIterable<ReceiptEvent>", description: "Reads the receipt: yields steps and fields. Stop when the signal aborts (Retake, or a new receipt)." },
        { name: "onSave", type: "(fields, source) => void | Promise", description: "Store the expense and add it to transactions. The flow moves to the list once it resolves." },
        { name: "fields", type: "string[]", default: "merchant, date, total, category, account", description: "The keys you expect, in order. Placeholders hold their place while reading." },
        { name: "threshold", type: "number", default: "0.85", description: "Fields under this confidence are flagged for a person, as are fields with a reason." },
        { name: "samples / defaultSample", type: "ReceiptSample[] / string", description: "Ready-made receipts to try, and one read as soon as the flow opens." },
        { name: "title", type: "ReactNode", default: "\"New expense\"", description: "The capture card's heading." },
        { name: "transactions", type: "Transaction[]", description: "The list the saved expense lands in." },
        { name: "today", type: "Day", description: "The day the list is read on: \"Today\" and \"Yesterday\" count from it." },
        { name: "onRecategorize", type: "(ids, category) => void", description: "Move rows to a category from the list." },
        { name: "onAttachReceipt", type: "(transaction) => void", description: "Attach a receipt to a row that has none." },
        { name: "onOpen", type: "(transaction) => void", description: "Open a row of the list." },
        { name: "listTitle", type: "ReactNode", default: "\"Activity\"", description: "The list's heading." },
        { name: "categories", type: "ExpenseCategory[]", default: "six defaults", description: "The category field and the list's tiles use these." },
        { name: "currency / locale", type: "string", default: "\"USD\" / \"en-US\"", description: "How the list writes money." },
        { name: "stage / defaultStage / onStageChange", type: "\"capture\" | \"reading\" | \"review\" | \"saved\"", default: "\"capture\"", description: "Controlled or uncontrolled stage, reported as the read starts, ends and the expense is saved. \"saved\" shows the list; the others show the capture card, which keeps its own phase." },
        { name: "className", type: "string", description: "Classes on the flow's column." },
      ],
    },
  ],
  handles: [],
  states: [
    { state: "Capture", moves: "A drop zone and the samples; on a phone, Take a photo first. A file or a sample starts the read.", timing: "until a receipt is picked" },
    { state: "Reading", moves: "The receipt with a scan line, the agent's steps live and placeholders for each field. Retake aborts the read.", timing: "as long as read streams" },
    { state: "Review", moves: "The amount large, every field with its confidence, the unsure one flagged with a reason. Save waits until each flag is confirmed or fixed.", timing: "until Save resolves" },
    { state: "Saved", moves: "The transactions list with the new expense in its day. Add expense opens a fresh capture.", timing: "stays" },
    { state: "Error", moves: "The read failed: Try another returns to capture.", timing: "until a new receipt" },
  ],
  worksWith: [
    { slug: "receipt-capture", title: "Receipt Capture", note: "Capture, reading and review: the first three steps." },
    { slug: "transactions-list", title: "Transactions List", note: "Where the saved expense lands, with search, filters and recategorise." },
  ],
  notes: [
    {
      title: "Wiring",
      paragraphs: [
        "Connect `read` to your reading model. It gets the photo or file and an AbortSignal; yield steps as the agent works and fields as it finds them, and stop when the signal aborts.",
        "Connect `onSave` to store the expense, then put the new row in `transactions`: the flow shows the list once the promise resolves. `onRecategorize` and `onAttachReceipt` act on the list's rows.",
      ],
    },
  ],
  whenToUse: [
    "Turning a phone photo of a receipt into an expense, with a person checking what the model is unsure of.",
    "An expense or card app where the saved receipt should land in the activity list straight away.",
  ],
  whenNotToUse: [
    "A batch of receipts grouped into a claim: use the [Approve an expense report flow](/docs/flow-approve-an-expense-report).",
    "Long documents with many typed fields: use [Document Extract](/docs/document-extract).",
  ],
};

export default meta;

export const flow: FlowSpec = {
  order: 1,
  domain: "money",
  blocks: ["receipt-capture", "transactions-list"],
  states: ["empty", "loading", "error", "approval", "ready", "done"],
  phone: true,
  steps: [
    {
      id: "capture",
      label: "Capture",
      hint: "Photo or file",
      caption: "Take a photo or drop a file. On a phone the camera opens first.",
      state: "empty",
      data: ["samples?", "fields?"],
      callbacks: [],
    },
    {
      id: "reading",
      label: "Reading",
      hint: "The agent reads it",
      caption: "The receipt stays in view while the agent's steps tick off and each field fills its placeholder. Retake stops the read.",
      state: "loading",
      data: ["read"],
      callbacks: ["read(source, signal)"],
    },
    {
      id: "review",
      label: "Review",
      hint: "1 field to check",
      caption: "Every field shows how sure the agent is; the service fee is flagged with its reason. Confirm or fix it and Save turns on.",
      state: "approval",
      data: ["threshold?", "categories?"],
      callbacks: ["onSave(fields, source)"],
    },
    {
      id: "saved",
      label: "Saved",
      hint: "In the list",
      caption: "The lunch sits at the top of today in the activity list, converted to dollars with its receipt. Tick rows to recategorise them.",
      state: "done",
      data: ["transactions", "today"],
      callbacks: ["onRecategorize(ids, category)"],
    },
  ],
};
