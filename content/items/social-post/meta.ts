import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "social-post",
  title: "Social Post",
  description: "A post or a reply from any social network, shown exactly as it was written: the author, the words with their line breaks and links, any pictures, and the date. The whole card links to the original in a new tab, long posts fold behind Show more, and a compact size suits a wall of quotes or a narrow column. Nothing is fetched: you pass the fields.",
  section: "Components",
  category: "Data display",
  usedFor: ["Kind words from customers on a landing page", "A post quoted inside a blog article", "Reactions on launch day", "Mentions collected in a changelog", "A strip of social proof under a hero"],
  examples: [
    { title: "Social Post", controls: ["Size", "Network", "Verified"], registry: ["social-post"] },
    { title: "Long text", controls: [], registry: ["social-post"] },
    { title: "Compact, with initials and with media", controls: [], registry: ["social-post"] },
  ],
  registry: ["social-post"],
  props: [
    {
      rows: [
        { name: "name", type: "string", description: "The author's display name. It also names the card for screen readers." },
        { name: "handle", type: "string", description: "Printed as @handle; a leading @ is optional." },
        { name: "avatar", type: "string", description: "A photo URL. Initials stand in when it is missing or fails to load." },
        { name: "verified", type: "boolean", default: "false", description: "Adds a check after the name, read out as Verified." },
        { name: "text", type: "string", description: "The post itself, unedited. Line breaks are preserved." },
        { name: "media", type: "{ src, alt, width?, height? }[]", description: "Up to four pictures under the text. Width and height hold the frame's shape before the image arrives." },
        { name: "date", type: "string | number | Date", description: "When it went out, printed like Nov 24, 2026 (UTC)." },
        { name: "href", type: "string", description: "The original post. The whole card becomes one link to it, opening in a new tab." },
        { name: "source", type: "SocialKind", default: "read from href", description: "Which network it came from: picks the corner mark and where @mentions and #tags link. \"site\" means a network with no mark of its own, and keeps mentions and tags as text." },
        { name: "size", type: "\"default\" | \"compact\"", default: "\"default\"", description: "Compact tightens the padding and type for walls and narrow columns." },
        { name: "clamp", type: "number", default: "0", description: "Cuts the text after this many lines and adds Show more, but only when the text really is longer. 0 shows everything." },
        { name: "expanded / defaultExpanded / onExpandedChange", type: "boolean / boolean / (open: boolean) => void", default: "- / false / -", description: "Controls the clamped text, or sets where it starts." },
        { name: "linkify", type: "boolean", default: "true", description: "Turns URLs, @mentions and #tags in the text into links." },
        { name: "noun", type: "string", default: "\"post\"", description: "The word in the card link's name, as in \"Open Lena Fischer's reply\"." },
        { name: "hideSource", type: "boolean", default: "false", description: "Leaves out the network mark in the corner." },
        { name: "footer", type: "ReactNode", description: "Extra content after the date: a network name, a reply count you track." },
        { name: "VerifiedMark", type: "{ className? }", description: "The check on its own, for a name line elsewhere." },
        { name: "postSegments", type: "(text, source?, links?) => PostSegment[]", description: "Splits text into plain runs, links, mentions and tags that join back to the exact original." },
      ],
    },
  ],
  handles: [
    "Keeps the post word for word: line breaks stay, and URLs, @mentions and #tags become links where the network has an address for them.",
    "Makes the whole card one link to the original while each link inside the text and the Show more button stay separately reachable by Tab.",
    "Clamps long text to a number of lines and only offers Show more when something is actually hidden.",
    "Falls back to initials when there is no photo or it fails, and keeps a picture's frame before it loads.",
    "Comes in a compact size for walls of quotes and narrow columns.",
  ],
  states: [
    { state: "Hover", moves: "A linked card's surface tints slightly", timing: "the kit's fast duration, ease out" },
    { state: "Show more", moves: "The clamp lifts and the full text shows; the button reads Show less", timing: "instant" },
    { state: "Reduced motion", moves: "Nothing animates", timing: "none" },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is an article labelled by the author's name, and its own link comes first in the Tab order, named for what it opens (\"Open Lena Fischer's post\", plus the network's name when it has a built-in mark).",
        "Links in the text are real links after the card link; the card link covers the rest of the card for the pointer.",
        "Show more is a button with aria-expanded and aria-controls pointing at the text.",
        "The verified check is an image named Verified; the avatar and the network mark are decoration.",
        "Give every picture alt text, or an empty alt when it is decoration.",
      ],
    },
  ],
  worksWith: [
    { slug: "avatar", title: "Avatar", note: "The photo or initials beside the name." },
  ],
  whenToUse: [
    "Showing something a real person posted publicly, with a way back to the original.",
    "A grid of reactions or testimonials where each one keeps its author and date.",
  ],
  whenNotToUse: [
    "A comment thread inside your own product: replies, reactions and editing need a comment component.",
    "A quote you wrote or edited yourself: a plain blockquote is more honest than a card that looks like a post.",
  ],
};

export default meta;
