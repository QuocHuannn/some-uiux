import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "api-playground",
  title: "API Playground",
  description:
    "Try an endpoint inside its docs. A small typed schema draws the fields for the path, query, headers and body; the body is a form or JSON and both edit the same value. The request shows as cURL, JavaScript, Python and Go while you type, and Send shows the status, time, size, headers and a JSON tree.",
  section: "Blocks",
  category: "Operations",
  usedFor: ["API reference pages where readers can try each call", "Onboarding: the first request, with the person’s own test key", "Internal tools for calls nobody has built a screen for"],
  examples: [
    { title: "API Playground", controls: [], registry: ["api-playground"] },
    { title: "Filter a list", controls: ["How the server behaves in this demo", "Fine Busy Offline Slow"], registry: ["api-playground"] },
    { title: "Several endpoints", controls: ["Endpoint", "Watering Report Forget"], registry: ["api-playground"] },
  ],
  registry: ["api-playground"],
  props: [
    {
      title: "ApiPlayground",
      rows: [
        { name: "endpoint", type: "ApiEndpoint", description: "{ method, baseUrl, path, title?, description?, auth?, pathParams?, query?, headers?, body? }. Leave it out while it loads: the card keeps its place." },
        { name: "onSend", type: "(request, signal) => Promise<ApiResponse>", description: "Does the call. Gets { method, url, headers, body? } and answers { status, statusText?, ms?, size?, headers?, body? }, whatever the status is. Reject only when nothing answered; the error’s message is shown. Without it there is no Send button." },
        { name: "languages", type: "ApiLanguage[]", default: "curl, javascript, pythonRequests, go", description: "{ id, label, highlight?, write(request) }. Add your SDK by writing one function." },
        { name: "token / defaultToken / onTokenChange", type: "string / string / (token) => void", description: "The token, when your page already has one. Nothing is stored." },
        { name: "height", type: "number", default: "320", description: "How tall the code and the answer get before they scroll." },
        { name: "className", type: "string", description: "Classes for the card." },
      ],
    },
    {
      title: "ApiField",
      rows: [
        { name: "name / description / required / default / placeholder", type: "string / string / boolean / any / string", description: "A default is filled in and sent. A placeholder is only shown." },
        { name: "type", type: '"string" | "number" | "integer" | "boolean" | "enum" | "array" | "object"', description: "string takes multiline; numbers take min and max; enum takes options; array takes items (a field) and max; object takes fields. They nest as deep as you need." },
      ],
    },
    {
      title: "ApiAuth",
      rows: [
        { name: "kind / header", type: '"bearer" | "header" / string', default: '- / "X-Api-Key"', description: "Authorization: Bearer, or the token alone in a header of your choice." },
        { name: "label / description / optional", type: "string / string / boolean", description: "The field, and whether the call works without a token." },
        { name: "variable", type: "string", default: '"API_TOKEN"', description: "The environment variable the code reads the token from." },
      ],
    },
  ],
  handles: [
    "An empty field is not sent. An empty string can still be sent from the JSON.",
    "Broken JSON never loses what was typed: the line and column are named, and the form waits until it is fixed or put back.",
    "Keys in the JSON that the schema does not know are kept, sent and listed.",
    "Send with something missing marks every problem and moves to the first one.",
    "The code reads the token from an environment variable. The real one goes in only after a tick, with a warning beside it, and clearing the token takes the tick away.",
    "Cancel answers at once, even when your function ignores the signal, and a late answer is dropped.",
    "An answer that belongs to an older version of the request says so.",
    "No answer at all (offline, blocked by the browser) is told apart from an answer with an error status.",
    "Text that is not JSON is shown as text, and an empty answer says it is empty.",
    "Another endpoint starts from its own values. A schema that arrives in parts keeps what was typed so far.",
  ],
  states: [
    { state: "Loading the schema", moves: "The card with grey bars", timing: "until it is there" },
    { state: "Sending", moves: "Send becomes Cancel and a clock counts", timing: "until answered" },
    { state: "Answered, failed, cancelled", moves: "Status, time and size, or a line that says what happened; read out once", timing: "none" },
    { state: "Changed since", moves: "A line above the answer", timing: "none" },
  ],
  worksWith: [
    { slug: "json-inspector", title: "JSON Inspector", note: "The tree in the answer, with search and copy path." },
    { slug: "code-block", title: "Code Block", note: "Draws the request as code." },
    { slug: "request-logs", title: "Request Logs", note: "What happened to calls that were made earlier." },
  ],
  notes: [
    {
      title: "Calling your API",
      paragraphs: [
        "Most APIs do not allow calls from another website, so onSend usually posts the request to a small route of your own that forwards it. Check the address there: forward only to your API.",
        "Use test keys. The token is kept in memory only and is never put in the address of the page.",
      ],
    },
    { title: "Keyboard", paragraphs: ["Ctrl or Command with Enter sends from any field. Everything else is an ordinary form."] },
  ],
  whenToUse: ["One endpoint on a docs page that readers should be able to call.", "A support or admin tool for a handful of calls with a known shape."],
  whenNotToUse: [
    "Showing what an endpoint takes, without calling it: use [Schema Display](/docs/schema-display).",
    "Sending a signed test event to somebody’s own server: use [Webhook Tester](/docs/webhook-tester).",
    "Install steps and a first call in one language: use [SDK Quickstart](/docs/sdk-quickstart).",
    "Reading a payload you already have: use [JSON Inspector](/docs/json-inspector).",
  ],
};

export default meta;
