import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "webhook-tester",
  title: "Webhook Tester",
  description:
    "A bench for one webhook endpoint. Choose an event type and its JSON body appears in an editor with tinted keys and values, line numbers and a parse check; Deliver test event signs it in the browser the Standard Webhooks way (an id, a timestamp and a v1 HMAC SHA-256 header) and hands it to your server. A three-step track shows the signature, the request leaving and the reply with its status and round trip. Tabs hold the response body, the response headers and the raw request, and a test log keeps the latest attempts, where a failed one can be sent again with a fresh signature.",
  section: "Blocks",
  category: "Operations",
  usedFor: ["A Test endpoint page in developer settings", "Onboarding that asks a customer to prove their handler answers 2xx", "Checking signature verification before switching an endpoint on", "Replaying a failed test after a fix"],
  examples: [
    { title: "Webhook Tester", controls: ["Demo", "Start over"], registry: ["webhook-tester", "button"] },
    { title: "Your backend", controls: ["Endpoint answers", "200 500 Nothing", "Last onSend"], registry: ["webhook-tester", "segmented-control"] },
  ],
  registry: ["webhook-tester"],
  props: [
    {
      rows: [
        { name: "events", type: "{ type: string; payload: unknown }[]", default: "four parcel events", description: "The picker's choices. Picking one replaces the editor text with its payload: objects are printed with two-space indents, strings go in untouched." },
        { name: "defaultEventType", type: "string", default: "first event", description: "The type picked on mount." },
        { name: "defaultEndpoint / onEndpointChange", type: "string / (url) => void", description: "The URL field. It must be https, or http on localhost; anything else stops the send and says why under the field." },
        { name: "secret", type: "string", default: "a demo secret", description: "Keys the signature (its UTF-8 bytes). Shown as its first five characters and dots until revealed. Signing happens in the page, so only pass a test secret." },
        { name: "headerPrefix", type: "string", default: '"webhook"', description: "Builds the three signing header names: <prefix>-id, <prefix>-timestamp and <prefix>-signature (v1,<base64>)." },
        { name: "sender", type: "{ name: string; mark?: ReactNode }", default: "Tallyroute, a parcel glyph", description: "Your product, named in the header line under the title with its 16px mark." },
        { name: "onSend", type: "(event: SignedTestEvent, signal) => Promise<EndpointReply>", description: "SignedTestEvent is { endpoint, eventType, id, signedAt, signature, headers, body }. Post it from your server and resolve { status, ms, headers?, body? }, or { status: 0, ms, error } when nothing answered. A rejection is logged as no response with the error's message. Without it only the sample endpoint answers, simulated, and your own events have no Deliver button." },
        { name: "onRetry", type: "(event, previous: TestDelivery, signal) => Promise<EndpointReply>", description: "For Retry on a failed log row. The event is signed again with a new timestamp; without this prop onSend handles it." },
        { name: "defaultLog", type: "TestDelivery[]", default: "three earlier tests", description: "Rows already in the log, newest first: { id, eventType, at, request, reply?, retried? }. at is a local ISO time without a zone. The first row starts selected. The log keeps eight rows." },
        { name: "autoPlay", type: "boolean", default: "true for the sample without onSend", description: "Delivers the first event once, about a second after half the card is on screen, unless the reader has pressed, typed or focused inside it." },
        { name: "title / className", type: "string", default: '"Test your endpoint"', description: "The heading, and a class on the root section (up to 760px wide)." },
        { name: "Helpers", type: "functions", description: "signPayload, endpointProblem, jsonProblem and simulateEndpoint are exported, so your server can check a signature the same way." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of sender, defaultEndpoint, events, secret or defaultLog is given. Pass one, and what is missing is left out. Sending needs onSend, a secret and events." },
      ],
    },
  ],
  handles: [
    "Typing in the editor keeps the indent of the line you leave and adds two spaces after an opening brace or bracket; a closing one right after the caret drops to its own line",
    "The footer says how big the body is while it parses, and which line and column break it when it does not; that line number turns red and Reindent waits until it parses",
    "The track turns each step from dashed to working to a check; a dot runs along the last line while the reply is outstanding, and the line takes green or red when it comes back",
    "Selecting a log row shows that attempt in the track and the tabs, so older replies stay readable",
    "Retry adds a fresh attempt at the top, marks the old row Retried and puts focus on the new row",
    "Side by side from 680px of card width, with the editor stretching to the height of the reply column; stacked below, and the log hides the clock under 420px",
  ],
  states: [
    { state: "Signing", moves: "First node spins; a new log row grows in at the top", timing: "240ms at least" },
    { state: "Sending", moves: "First line fills; second node spins", timing: "260ms fill" },
    { state: "Waiting", moves: "Dot runs along the last line, again and again", timing: "900ms a lap" },
    { state: "2xx", moves: "Node and line turn green; status and round trip swap in", timing: "160ms swap" },
    { state: "Error status / no response", moves: "Red (or amber for no reply) chip; Retry appears on the row", timing: "160ms swap" },
    { state: "Invalid URL or JSON", moves: "Send moves focus to the field and says what is wrong", timing: "static" },
    { state: "Reduced motion", moves: "No dot, fills or row glide; every status and focus move stays", timing: "0ms" },
  ],
  worksWith: [
    { slug: "webhooks", title: "Webhooks", note: "The console for every endpoint; link a row's Test button here." },
    { slug: "api-keys", title: "API Keys", note: "The other half of a developer settings page." },
    { slug: "domain-verify", title: "Domain Verify", note: "Another setup step that checks a customer's side before going live." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every field has a visible label, and the editor is named after the event type with its parse result as its description; aria-invalid is set while the body does not parse. The secret stays hidden from screen readers until the eye button (a pressed toggle) reveals it.",
        "The reply tabs use the tabs pattern with arrow keys, Home and End; the panel takes focus so a long body scrolls from the keyboard. Log rows are buttons named with the event, the status and the time, and the selected one carries aria-current. Status chips always pair an icon with a code or a word.",
        "Sends the reader starts are spoken in one polite region, with a note that nothing left the page when the built-in handler answered; the sample send on scroll stays quiet. When Retry goes away, focus moves to the new attempt's row.",
      ],
    },
    {
      title: "Signing and sending",
      paragraphs: [
        "The signature follows the Standard Webhooks scheme: base64 HMAC SHA-256 over id.timestamp.body, sent as v1,<signature>. It needs WebCrypto, so outside a secure context the header carries a placeholder. Never post from the browser straight to a customer's URL: hand the SignedTestEvent to your server, which can re-sign it to check and then makes the request.",
      ],
    },
  ],
  whenToUse: ["Letting a customer try one endpoint, with a real signature, before they rely on it.", "Support or internal tools that resend a failed test once the handler is fixed."],
  whenNotToUse: [
    "Listing every endpoint with its subscriptions, health and history: use [Webhooks](/docs/webhooks).",
    "Arbitrary methods, headers or non-JSON bodies: this only sends signed JSON with POST.",
    "A delivery log with thousands of rows: the test log keeps the last eight.",
  ],
};

export default meta;
