import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-magazine",
  title: "Magazine",
  description:
    "The website of an independent magazine, held together by a handrail. It runs under the name, turns down beside the cover and carries the contents, each stretch as long as its article takes to read. Reading paints it, and it keeps your place: come back and the front knows which article you let go of, and under which heading. Eight articles in full, with margin notes, pull quotes, a measured figure and three text sizes, a search that reads every word, notes included, and a choice of paper, files or one copy. Black, paper and one loud colour per issue.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["An independent magazine, journal or zine", "A long-form newsletter that outgrew the inbox", "The essays or stories of a studio, museum or charity", "A student paper with issues and an archive"],
  examples: [
    { title: "Magazine", controls: [], registry: ["template-magazine"] },
    { title: "A night workers' zine, half read", controls: [], registry: ["template-magazine"] },
  ],
  registry: ["template-magazine"],
  props: [
    {
      rows: [
        { name: "magazine", type: "Magazine", default: "a made-up quarterly about public things", description: "Everything on the page: the name, the issue with its theme, date and spot colour, articles, who goes where on the front, words to try when a search finds nothing, plans with their terms, postage by region and the imprint." },
        { name: "art", type: "Record<string, ComponentType<ArtProps>>", default: "ten two-colour drawings", description: "Drawings by the names articles use. Draw in currentColor, --spot and --plate and they follow the issue and the theme. A component that renders a photograph works too." },
        { name: "onSubscribe", type: "(subscription) => Promise<void>", description: "Takes a subscription with its plan, region, address and total. Reject with an Error to keep the form filled in and show its message." },
        { name: "defaultPlaces", type: "Record<string, Place>", default: "{}", description: "Places a first visit starts with, by article id, for a reader you already know. Once they read here, their own places count." },
        { name: "storageKey", type: "string | null", default: "from the name", description: "The localStorage key for places and text size. Null keeps them in memory." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Article", type: "magazine-data.ts", description: "`body` is a list of paragraphs, headings, quotes and figures. Text may hold *emphasis* and [^1], which places the first of `notes` in the margin. Reading time is counted from the words." },
      ],
    },
  ],
  handles: [
    "Sets one lead, a second story, a third and a group of short pieces at different sizes, so the front has an opinion about what to read.",
    "Turns the contents into a rail where each article is as long as it takes to read, painted as far as you got.",
    "Remembers the furthest line you read, by paragraph, so the place survives another screen size or text size. A jump to the end does not count as reading, and neither does opening a short piece. Turning a phone or changing the text size keeps you at your line.",
    "Puts notes in the margin where there is one and under their paragraph where there is not.",
    "Searches titles, names, tags, notes and full text without caring about accents, curly quotes or stray punctuation, marks every match and quotes the line it was found in; an empty result offers other sections, words that work and a way to suggest the story.",
    "Adds postage by region for a year or a single copy, and asks for an address only when something is posted.",
    "Keeps every view on its own address, so a shared link and a reload land where they should. Back returns to where you had scrolled, in browsers with the Navigation API; in others it opens the view at its top.",
  ],
  states: [
    { state: "First render", moves: "The front, unread; kept places, the text size and a deep link are read after hydration", timing: "after mount" },
    { state: "Reading", moves: "The rail is painted down to your furthest line and the knob follows the line you are at", timing: "with the scroll" },
    { state: "Coming back", moves: "The front names the article and heading you let go of; the article offers to take hold again or start over", timing: "at once" },
    { state: "Note", moves: "Lights up in the margin, or opens under the paragraph", timing: "200ms" },
    { state: "Nothing found", moves: "Says so, and offers what does exist", timing: "as you type" },
    { state: "Subscribing", moves: "The button waits, then a thank you takes the form's place, or a message explains the refusal", timing: "as onSubscribe answers" },
    { state: "Reduced motion", moves: "Jumps between headings are instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "segmented-control", title: "Segmented Control", note: "Installed with it. Sections and text size." },
    { slug: "email-input", title: "Email Input", note: "Installed with it. Catches a mistyped address before the bill is sent there." },
    { slug: "toc-progress", title: "TOC Progress", note: "The same idea for documentation, with its own line." },
    { slug: "footer-columns", title: "Footer Columns", note: "When the magazine grows a shop and a stockist list." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The contents are an ordered list that says section and minutes left in words; the rail repeats it for the eye. A note mark is a button that names its note, and notes follow their paragraph in reading order at every width. Changing view moves focus to the new heading, and taking hold again moves it to the paragraph you left.",
        "Matches in search are marked elements, and the number of pieces is announced as it changes.",
      ],
    },
    {
      title: "Type",
      paragraphs: ["Headings use a slab or a sturdy bold serif the system already has: Rockwell on Apple and where Office is installed, Cambria on Windows, Noto Serif on Android. Text is set in Charter, Cambria or Noto Serif. The name at the top is sized by its length, so a long one still fits a phone."],
    },
    {
      title: "One colour per issue",
      paragraphs: ["`issue.spot` is the second colour of the print run and the text that goes on it. Black, paper and that colour are all the page uses, so a new issue is a new site without touching a class. The spot colour is never used for text on paper, which keeps a pale one readable."],
    },
  ],
  whenToUse: ["Writing is the product, and people come to read it to the end.", "You publish in issues, or could."],
  whenNotToUse: ["Product documentation: use [Docs Site](/docs/template-docs-site).", "Managing articles behind the scenes: use [Help Articles](/docs/template-help-articles) or [AI CMS](/docs/template-ai-cms)."],
};

export default meta;
