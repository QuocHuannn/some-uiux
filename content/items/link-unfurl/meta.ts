import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "link-unfurl",
  title: "Link Unfurl",
  description:
    "A message composer that gives the links you paste a preview. Each finished address gets a chip under the field with a light sweep while its details load, then the chip grows into a full preview card with the site, title, description and picture. Fold a card back to its chip, remove the preview and keep the link, or delete the address and its preview goes with it.",
  section: "Components",
  category: "Chat",
  usedFor: ["Chat threads, comment boxes and note apps, wherever links get shared", "Composers that should show what a link is before it is sent", "Inputs backed by a link-preview service you run"],
  examples: [{ title: "Link Unfurl", controls: ["Paste a link", "Cabin", "Talk", "Recipe, no picture", "No preview"], registry: ["link-unfurl", "button"] }],
  registry: ["link-unfurl"],
  props: [
    {
      rows: [
        { name: "resolve", type: "(address: string, abort: AbortSignal) => Promise<LinkUnfurlPreview | null>", default: "a preview from the address", description: "Fetches { title, description?, image?, imageAlt?, siteName?, favicon? } for an address, usually from your server (Open Graph, oEmbed). Return null for none; the chip then offers a retry. The abort signal fires if the address is deleted, the preview dismissed, or the message goes out." },
        { name: "autoExpand", type: "boolean", default: "true", description: "Grow the card as soon as the preview arrives. false keeps the chip until it is pressed." },
        { name: "maxPreviews", type: "number", default: "3", description: "Previews at once; addresses past this many stay plain text. A removed preview does not count." },
        { name: "onSend", type: "(message: LinkUnfurlMessage) => void | Promise<unknown>", description: "Enter or Send, with { text, previews } (the previews not removed). A promise holds the composer while it runs; it clears on success, and a rejection's message shows under it as an alert." },
        { name: "label / placeholder", type: "string", default: "\"Message\" / \"Write a message\"", description: "The field's accessible name and its empty text." },
        { name: "defaultValue", type: "string", description: "Starting text; its addresses unfurl after mount." },
        { name: "sendLabel", type: "string", default: "\"Send\"", description: "The send button's text." },
        { name: "ref", type: "Ref<LinkUnfurlHandle>", description: "paste(text) inserts at the caret as a paste does, so every address in it unfurls; focus() focuses the field." },
      ],
    },
  ],
  handles: [
    "An address counts once it is pasted or followed by a space or a new line, so a half-typed address never starts a request; editing text after it keeps its preview",
    "The card grows out of the chip's own box and folds back into it on the same path; its contents fade in as it lands",
    "Removing an address from the text drops its chip or card and aborts a request still in flight; a duplicate address shares one preview",
    "A page without a preview leaves a chip that says so and retries on a press; a preview without a picture is a shorter card",
    "Focus has a place to go whenever its control disappears: Fold hands it to the chip, a chip that opens hands it to Fold, and Remove preview hands it back to the message",
    "Enter sends the message and Shift+Enter starts a new line; composing with an input method never sends mid-word",
  ],
  states: [
    { state: "Loading", moves: "A soft sweep runs across the chip", timing: "1.1s loop" },
    { state: "Preview arrives", moves: "Chip grows into the card, contents fade in", timing: "410ms glide" },
    { state: "Fold", moves: "Card shrinks back into the chip", timing: "180ms" },
    { state: "Sending", moves: "Spinner on Send and the field is read-only; the composer clears when it lands and the field keeps focus", timing: "none" },
    { state: "Reduced motion", moves: "No sweep; cards fade in and out without travel", timing: "120ms" },
  ],
  worksWith: [
    { slug: "link-preview", title: "Link Preview", note: "The card each unfurl becomes; use it alone for links already known." },
    { slug: "related-links", title: "Related Links", note: "A list of sources under an answer." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The message is a labelled textarea with its keys described. Each chip is a button named by what it will do (\"Show the preview of …\", \"No preview for …. Try again\"); while loading it is aria-busy and aria-disabled, so it keeps focus. Every card is a real link with named Fold and Remove buttons.",
        "A polite live region says when a preview loads, opens, folds, is removed or is missing, and when the message is sent. A failed send is an alert. While a preview loads, the chip has a sweep, grey text and a globe icon, so colour is never the only cue.",
      ],
    },
    {
      title: "Wiring it",
      paragraphs: [
        "Fetch previews on your server so pages cannot see your users, cache them by address, and honour the abort signal. Pictures render through Link Preview, which drops a picture that fails to load.",
      ],
    },
  ],
  whenToUse: ["Message boxes in products where people paste links all day.", "When people should see what a link is before they send it."],
  whenNotToUse: ["Showing a link that is already known: use [Link Preview](/docs/link-preview).", "Rich text editing with inline links: this is a plain-text composer."],
};

export default meta;
