import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "link-preview",
  title: "Link Preview",
  description: "A link shown as a card: the page's picture, its site, title and a line of description, opening in a new tab. A compact row for lists of sources, a skeleton in the final shape while the details load, and the site's initial where there is no icon. Unsafe links render as plain text.",
  section: "Components",
  category: "Data display",
  usedFor: ["A link an assistant shares in its reply", "Sources under an answer", "Links in a chat or a comment", "Bookmarks and reading lists"],
  examples: [
    { title: "Link Preview", controls: ["Layout", "Card, Compact", "State", "Loaded, Loading, No picture"], registry: ["link-preview"] },
    { title: "A list of sources", controls: [], registry: ["link-preview"] },
  ],
  registry: ["link-preview"],
  props: [
    {
      rows: [
        { name: "hrefrequired", type: "string", default: "required", description: "Where the card goes. Checked by safeHref: a javascript:, data: or protocol-relative URL renders the card as plain text with no link." },
        { name: "title / description", type: "string", description: "Two lines of title, two of description (one in compact). Without a title the host is shown." },
        { name: "image / imageAlt", type: "string", description: "The page's preview picture. One that fails to load is dropped and the card closes up." },
        { name: "imageRatio", type: "string", default: '"1.91 / 1"', description: "CSS aspect ratio of the picture in the card layout, so it never jumps when it loads." },
        { name: "siteName", type: "string", default: "the host without www.", description: "The line above the title." },
        { name: "favicon", type: "string", description: "A small site icon. Without one, or when it fails, the site's initial." },
        { name: "layout", type: '"card" | "compact"', default: '"card"', description: "Picture on top, or a row with a small square picture for lists." },
        { name: "loading", type: "boolean", default: "false", description: "A skeleton in the final shape (role status, \"Loading link preview\"), still with reduced motion." },
        { name: "hostOf", type: "function", description: "The host of a URL without www., as the card writes it." },
      ],
    },
  ],
  handles: [
    "Makes the whole card one link and one Tab stop, named by its title and site, described by its description, and saying it opens a new tab.",
    "Drops unsafe URLs to plain text instead of linking them.",
    "Drops a broken picture and closes up, and shows the site's initial when the icon is missing or broken.",
    "Keeps the picture's shape with an aspect ratio, and loads in a skeleton of the same shape.",
  ],
  states: [
    { state: "Hover", moves: "The card tints and lifts a hair", timing: "120ms, ease-out" },
    { state: "Loading", moves: "The skeleton pulses", timing: "2s loop; still with reduced motion" },
    { state: "Broken picture", moves: "The picture is removed", timing: "Instant" },
  ],
  worksWith: [
    { slug: "ai-answer", title: "AI Answer", note: "An answer whose sources are listed under it." },
    { slug: "citations", title: "Citations", note: "Numbered sources tied to sentences." },
    { slug: "card", title: "Card", note: "The surface for anything that is not a link." },
  ],
  notes: [],
  whenToUse: [
    "A link that deserves more than its URL: in a reply, a feed, or a list of sources.",
  ],
  whenNotToUse: [
    "A link inside running text: use a plain link.",
    "Sources tied to sentences of an answer: use [Citations](/docs/citations).",
  ],
};

export default meta;
