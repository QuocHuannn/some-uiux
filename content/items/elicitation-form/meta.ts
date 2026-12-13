import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "elicitation-form",
  title: "Elicitation Form",
  description: "A tool server stops mid-run to ask the person for a few details. The form is built from the server's schema, checks each field as it is left, and answers with Send, Decline or Not now, then stays in the thread as a receipt of what was sent.",
  section: "Blocks",
  category: "Agents",
  usedFor: ["MCP elicitation requests: a deploy target, a version, an approver", "Settings a tool needs before it can continue", "Choices a server cannot guess, like a data region", "A record in the thread of what the person shared"],
  examples: [
    { title: "Elicitation Form", controls: ["Send", "At once, Slow, Fails", "Card", "Open, Disabled"], registry: ["elicitation-form"] },
    { title: "Long lists and answered requests", controls: [], registry: ["elicitation-form"] },
  ],
  registry: ["elicitation-form"],
  props: [
    {
      rows: [
        { name: "serverrequired", type: "{ name, icon? }", default: "required", description: "Who asks. Named in the title and the receipt; the logo falls back to initials." },
        { name: "messagerequired", type: "ReactNode", default: "required", description: "What the server needs and why, in its own words." },
        { name: "schemarequired", type: "ElicitationSchema", default: "required", description: "The request's requestedSchema: { properties, required? }. Strings (minLength, maxLength, format email, uri, date, date-time; impossible dates are refused, and date-time is sent as RFC 3339 in UTC, e.g. 2026-12-12T14:00:00Z), numbers and integers (minimum, maximum), booleans, and string enums with enumNames. Fields render in the order given." },
        { name: "defaultValues", type: "Partial<ElicitationValues>", description: "Starting values. Schema defaults fill the rest." },
        { name: "onValuesChange", type: "(values) => void", description: "Every change, as the values would be sent: numbers as numbers, empty optional fields left out." },
        { name: "onAccept", type: "(values) => void | Promise<unknown>", description: "Send. Runs only when every field passes; otherwise focus moves to the first problem. A promise keeps the button busy, a rejection shows its message and keeps the form." },
        { name: "onDecline", type: "() => void | Promise<unknown>", description: "Decline: the person refuses and the server is told." },
        { name: "onCancel", type: "() => void", description: "Shows Not now: dismissed without an answer (the protocol's cancel)." },
        { name: "status / defaultStatus", type: "\"pending\" | \"accepted\" | \"declined\" | \"cancelled\"", default: "\"pending\"", description: "The outcome. Accepted shows what was sent (sentValues, or the values from Send)." },
        { name: "sentValues", type: "ElicitationValues", description: "For a request that was answered before the card mounted." },
        { name: "note", type: "ReactNode", description: "The line under the fields. Default: a reminder never to type passwords or keys; servers must not ask for them." },
        { name: "disabled", type: "boolean", default: "false", description: "Read only, with \"No longer taking answers\"." },
        { name: "helpers", type: "draftProblems, fieldProblem, toValues, valueText", description: "The same rules the card uses, for checking an answer on the server side." },
      ],
    },
  ],
  handles: [
    "Builds text, email, link, date, number, switch, radio and select fields from the schema; four or fewer options are radios, more become a select.",
    "Checks a field when the person leaves it and every field on Send, with the reason in words under it, and moves focus to the first one that needs work.",
    "Sends numbers as numbers and leaves empty optional fields out, so the server gets the shape it asked for.",
    "Keeps Decline and Not now apart: one tells the server no, the other just closes the request.",
    "Turns into a receipt that lists what was sent, or says it was declined or dismissed, and keeps focus on the card when the buttons go away.",
  ],
  states: [
    { state: "Waiting", moves: "Fields and three buttons", timing: "Instant" },
    { state: "Field left with a problem", moves: "The reason appears under it", timing: "Instant" },
    { state: "Sending", moves: "Send shows a spinner; the fields lock", timing: "Until the promise settles" },
    { state: "Sent", moves: "The form becomes a list of what was sent", timing: "Instant" },
    { state: "Failed", moves: "The reason shows above the buttons; the form stays", timing: "Instant" },
  ],
  worksWith: [
    { slug: "mcp-servers", title: "MCP Servers", note: "Where the server that asks was connected." },
    { slug: "question-flow", title: "Question Flow", note: "When the agent itself asks, one question at a time." },
    { slug: "permission-grant", title: "Permission Grant", note: "When the server wants access, not values." },
  ],
  notes: [{ title: "Accessibility", paragraphs: ["The card is a region named by its title and described by the server's message. Every field has a visible label; required fields carry aria-required, invalid ones aria-invalid with the reason tied by aria-describedby.", "Few options are a radio group with arrow keys; more are a native select. Send moves focus to the first field that needs work, and focus stays on the card when the buttons turn into the receipt. The outcome is said politely."] }, { title: "Flat schemas", paragraphs: ["The schema is flat by design: MCP elicitation allows primitives only, no nested objects or arrays."] }],
  whenToUse: ["A connected tool server needs a few structured values from the person before it can go on."],
  whenNotToUse: [
    "The agent asks open questions of its own: use [Question Flow](/docs/question-flow).",
    "Approving an action rather than giving values: use [Approval Prompt](/docs/approval-prompt).",
  ],
};

export default meta;
