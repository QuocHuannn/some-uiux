import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "reply-wall",
  title: "Reply Wall",
  description: "Posts and replies people wrote about you, as a wall of Social Post cards in columns that drift up at their own speeds behind soft faded edges. Every card opens the original. It holds under the pointer, on focus and with its Pause button, and stands still under reduced motion.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Launch day replies", "What people said about a release", "Event or meetup recap", "Social proof near pricing"],
  examples: [
    { title: "Reply Wall", controls: ["Columns", "2 3 4", "Speed", "12 px/s 20 px/s 32 px/s", "Motion", "Alternate Still"], registry: ["reply-wall"] },
  ],
  registry: ["reply-wall"],
  props: [
    {
      rows: [
        { name: "posts", type: "SocialPostData[]", description: "The posts: name, handle, avatar, verified, text, media, date, href and source." },
        { name: "eyebrow / title / lead", type: "ReactNode", description: "The section heading." },
        { name: "align", type: "\"start\" | \"center\"", default: "\"center\"", description: "Heading alignment." },
        { name: "heading", type: "{ size?, layout?, eyebrowStyle? }", description: "How the heading is set: size \"display\" and layout \"split\" for a landing page." },
        { name: "columns", type: "2 | 3 | 4", default: "3", description: "Columns from 1024px wide. A phone gets one, 640px two." },
        { name: "height / phoneHeight", type: "number", default: "640 / 520", description: "Height of the moving wall from 640px, and on a phone." },
        { name: "speed", type: "number", default: "20", description: "Px per second of the first column; the others run a little faster or slower." },
        { name: "alternate", type: "boolean", default: "false", description: "Every second column drifts down instead." },
        { name: "clamp", type: "number", default: "7", description: "Cut long posts after this many lines, with Show more. 0 shows everything." },
        { name: "size", type: "\"default\" | \"compact\"", default: "\"compact\"", description: "Card size." },
        { name: "noun", type: "string", default: "\"reply\"", description: "The word in each card's link name, as in \"Open Maya Okafor's reply\"." },
        { name: "paused / still", type: "boolean", description: "Hold the wall (controlled), or show every card once with no motion." },
        { name: "spacing", type: "\"default\" | \"tight\"", default: "\"default\"", description: "Section padding; tight inside a page or a frame." },
        { name: "footnote", type: "ReactNode", description: "Small print under the wall, such as where the posts come from." },
      ],
    },
  ],
  handles: [
    "Shares the posts out across columns by length so the columns end about even, and gives each column its own pace so the wall never moves as one sheet.",
    "Picks the column count in CSS (one on a phone, two from 640px, yours from 1024px), so the server markup is right and nothing jumps on load.",
    "Holds under the pointer and while focus is inside, has a Pause button, and stops off screen and in a hidden tab.",
    "Reads each post once: the loop copies are hidden from screen readers and from Tab, and each card is one link to its original.",
    "Shows every card once, still, in its column under reduced motion or with still.",
  ],
  states: [
    { state: "First render", moves: "Columns at their start; they move only while on screen", timing: "none" },
    { state: "Drifting", moves: "Each column moves at its own steady speed", timing: "linear, about 16 to 26 px/s" },
    { state: "Hover or focus inside", moves: "Every column holds where it is", timing: "0ms" },
    { state: "Paused", moves: "The same hold, until Play", timing: "0ms" },
    { state: "Reduced motion or still", moves: "Every card once, no Pause button", timing: "none" },
  ],
  worksWith: [
    { slug: "social-post", title: "Social Post", note: "The card each post is drawn with; use it on its own in an article." },
    { slug: "marquee", title: "Marquee", note: "The loop that moves each column." },
    { slug: "testimonials", title: "Testimonials", note: "Quotes with a role and a company instead of posts." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The Pause button is a toggle with aria-pressed. The wall also holds while the pointer is over it and while focus is inside, so a card reached by Tab stays put.",
        "Each column is a list. Only the first copy of every card can be tabbed to or read; the copies that make the loop are aria-hidden and inert.",
        "Each card is one link named for what it opens, in a new tab.",
      ],
    },
    {
      title: "Content",
      paragraphs: ["Show posts word for word, ask the author before you use theirs, and link every card to its original."],
    },
  ],
  whenToUse: [
    "Real replies about a launch on a marketing site, each linking back to the original, close to pricing.",
    "A recap of what people said during an event or a meetup.",
  ],
  whenNotToUse: [
    "Quotes with a job title and a company: use [Testimonials](/docs/testimonials).",
    "One post inside an article: use [Social Post](/docs/social-post).",
    "Posts you edited or have not asked to show.",
  ],
};

export default meta;
