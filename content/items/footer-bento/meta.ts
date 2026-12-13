import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "footer-bento",
  title: "Footer Bento",
  description: "A marketing footer laid out as two uneven bento rows: a brand statement, a pill newsletter sign-up, three link columns with optional badges, the latest release and a 30-day uptime strip, over a quiet legal line.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "Product or developer marketing site footer",
    "A footer that also sells the newsletter and the changelog",
    "Sites that want to show uptime without a status page link alone",
  ],
  examples: [
    { title: "Footer Bento", controls: ["Status", "With incidents All normal", "Tiles", "Newsletter Release"], registry: ["footer-bento"] },
  ],
  registry: ["footer-bento"],
  props: [
    {
      rows: [
        { name: "brand / headline / origin", type: "ReactNode", description: "The brand tile: your mark, a two-line statement and a quiet line such as where you work from." },
        { name: "socials", type: "FooterBentoSocial[]", default: "[]", description: "{ href, kind?, label?, icon? }. The platform mark is picked from the URL; pass icon and label for anything else." },
        { name: "newsletter / topRightSlot", type: "FooterBentoNewsletter / ReactNode", description: "The pill email field with checks, a busy state and a thank-you line. Leave it out, or put your own tile there." },
        { name: "columns", type: "FooterBentoColumn[]", description: "{ title, links: { label, href, badge?, external? }[] }. Three columns read best." },
        { name: "release", type: "FooterBentoRelease", description: "{ label?, date?, version, title, highlights?, href?, linkLabel? }: the latest release tile." },
        { name: "status", type: "FooterBentoStatus", description: "{ label?, headline, href?, linkLabel?, uptime?, bars }: the status tile, with one bar per day, oldest first." },
        { name: "copyright / legal", type: "ReactNode / { label, href }[]", description: "The legal line under the cards." },
        { name: "onNavigate", type: "(href, event) => void", description: "Hand internal links to your router." },
        { name: "containerClassName", type: "string", default: "\"max-w-6xl\"", description: "Width of the footer, to match your page container." },
      ],
    },
  ],
  handles: [
    "Lays out the brand tile and newsletter on the first row, then links, release and status on the second, and stacks them cleanly on tablet and phone.",
    "Checks the email in place, shows a busy button while onSubscribe runs, shows a returned or thrown error under the pill, and swaps to a thank-you line without a jump.",
    "Puts small badges beside links (New, 2 open) and draws social marks from their URLs.",
    "Makes each day of the uptime strip hoverable and focusable, and writes that day into the line under it.",
    "Fills the grid when the newsletter, release or status tile is left out.",
  ],
  states: [
    { state: "Subscribe", moves: "Busy label, then the thank-you line swaps in", timing: "180ms, ease out" },
    { state: "Invalid email", moves: "Red ring and a message under the pill", timing: "120ms, ease out" },
    { state: "Uptime bar hover or focus", moves: "The line under the strip swaps to that day", timing: "180ms, ease out" },
    { state: "Changelog link hover", moves: "The arrow nudges 2px right", timing: "120ms, ease out" },
    { state: "Reduced motion", moves: "Every swap settles at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "footer-columns", title: "Footer Columns", note: "A lighter footer with columns and no cards." },
    { slug: "footer-status", title: "Footer Status", note: "A simpler footer built around one status pill and uptime bar." },
    { slug: "newsletter", title: "Newsletter", note: "The sign-up on its own, for the middle of a page." },
  ],
  notes: [],
  whenToUse: [
    "A product or developer site that wants its footer to carry the newsletter, the latest release and uptime as well as the links.",
    "A footer with a clear hierarchy of cards that holds up from desktop down to a phone.",
  ],
  whenNotToUse: [
    "A one-page site that needs a single quiet line: use [Footer Minimal](/docs/footer-minimal).",
    "An app footer with a theme switcher and folding sections on mobile: use [Site Footer](/docs/site-footer).",
  ],
};

export default meta;
