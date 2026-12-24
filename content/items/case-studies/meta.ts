import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "case-studies",
  title: "Case Studies",
  description:
    "Customer stories for a marketing site. An index of cards with the customer, the outcome in one line and a big headline number, filtered by industry; or each story's quote beside its numbers. A story page sets the outcome numbers in a band, then challenge, solution and results with a pull quote, beside a sticky sidebar of facts. Neutral monograms when there is no logo.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Customer stories index", "Proof section on a landing page", "A single case study page", "Results by industry"],
  examples: [
    { title: "Case studies", controls: [], registry: ["case-studies"] },
    { title: "Spotlight", controls: [], registry: ["case-studies"] },
    { title: "Story page", controls: [], registry: ["case-studies"] },
  ],
  registry: ["case-studies"],
  props: [
    {
      title: "CaseStudies",
      rows: [
        { name: "stories", type: "{ id, customer, logo?, monogram?, image?, industry?, title, summary?, metrics?, quote?, href? }[]", description: "metrics[0] is the card's headline number. image ({ src, alt }) puts a picture of the work across the top of the grid card. With href the whole card is one link." },
        { name: "variant", type: "\"grid\" | \"spotlight\"", default: "\"grid\"", description: "grid: cards in 1, 2 or 3 columns by container width. spotlight: each story's quote (or title) beside its first two metrics." },
        { name: "filter", type: "boolean", default: "true with 2+ industries", description: "Grid: industry chips with counts; the result count is announced." },
        { name: "readLabel", type: "string", default: "\"Read the story\"", description: "The link line at the foot of a linked card." },
        { name: "action", type: "MarketingAction", description: "A secondary button under the stories." },
        { name: "eyebrow / title / lead / align / spacing", type: "ReactNode / \"start\" | \"center\" / \"default\" | \"tight\"", default: "\"center\" / \"default\"", description: "The section heading and padding, as in the other marketing sections." },
      ],
    },
    {
      title: "CaseStudy",
      rows: [
        { name: "story", type: "CaseStudyStory", description: "Its first three metrics fill the results band; its quote becomes the pull quote." },
        { name: "sections", type: "{ title, body }[]", description: "Challenge, solution, results… The pull quote sits after the second." },
        { name: "facts", type: "{ label, value }[]", description: "The sidebar: size, region, team, products used, time to launch." },
        { name: "back / action", type: "MarketingAction", description: "A back link above the title, and a button at the foot of the sidebar." },
        { name: "media", type: "ReactNode", description: "A lead image or product shot under the results band (e.g. a MediaFrame)." },
      ],
    },
  ],
  handles: [
    "Builds the industry chips from the stories and filters the cards; the count is announced to screen readers.",
    "Makes a whole card one link (a stretched link on the title), so it is one Tab stop with a ring around the card.",
    "Reads each metric as its label then its value, so a screen reader hears \"median first reply, 1m 48s\" rather than a bare number.",
    "Keeps the story sidebar beside the article from 896px of container width and under it below, sticky while you read.",
    "Exports CustomerMark and customerMonogram for the same mark in a logo strip or a quote.",
  ],
  states: [
    { state: "Linked card, hover", moves: "The surface shifts one step and the arrow darkens", timing: "120ms, ease out" },
    { state: "Filter chip pressed", moves: "Cards swap in place; the count is announced", timing: "instant" },
    { state: "Reduced motion", moves: "Same; only colours change", timing: "0ms" },
  ],
  worksWith: [
    { slug: "testimonials", title: "Testimonials", note: "Short quotes without numbers, for a homepage band." },
    { slug: "logo-cloud", title: "Logo Cloud", note: "Logos of the customers whose stories you link." },
    { slug: "stats-band", title: "Stats Band", note: "Aggregate numbers across all customers." },
  ],
  notes: [
    {
      title: "Numbers",
      paragraphs: [
        "Lead with one number the reader cares about, and say what it is measured against (\"down from 9 hours\", \"first 90 days\"). A number without a baseline reads as marketing.",
        "Use a customer's name and logo only with their written permission.",
      ],
    },
  ],
  whenToUse: ["Three to twelve stories with a measurable outcome each.", "A dedicated page per story that sales can send."],
  whenNotToUse: ["Quotes without results: use [Testimonials](/docs/testimonials).", "Long-form articles with a byline: use a blog post."],
};

export default meta;
