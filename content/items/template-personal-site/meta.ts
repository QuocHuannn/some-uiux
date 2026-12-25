import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-personal-site",
  title: "Personal Site",
  description: "One person’s site with writing at its centre. The introduction, set large, is made of the first sentences of things they wrote. Press one and the rest unfolds right there, in the middle of the paragraph; when it’s read, the introduction goes on. “Who’s asking?” tells it differently for a stranger, a colleague or a friend, with other posts. Behind it stands an archive that finds any of 195 entries by a word, footnotes that sit in the margin or open in place, code, unfinished drafts that say what they’re missing, a feed, a mail list and a letter that isn’t lost.",
  section: "Templates",
  category: "Landing pages",
  usedFor: [
    "Somebody who writes: essays, notes, half-finished thoughts",
    "A developer’s or researcher’s site that isn’t a portfolio",
    "A newsletter’s home, with its archive",
    "Moving years of short notes to a place of their own"
  ],
  examples: [
    {
      title: "Personal Site",
      controls: [],
      registry: [
        "template-personal-site"
      ]
    },
    {
      title: "The first week",
      controls: [],
      registry: [
        "template-personal-site"
      ]
    },
    {
      title: "One bar of signal",
      controls: [],
      registry: [
        "template-personal-site"
      ]
    }
  ],
  registry: [
    "template-personal-site"
  ],
  props: [
    {
      rows: [
        {
          name: "site",
          type: "Site",
          default: "a made-up planner of bus timetables, with 195 entries",
          description: "The person, `tellings` (introductions made of your own words and entry slugs), `entries`, `topics`, the feed address and what subscribers get in `mail`. Leave `mail` out and there is no form for it."
        },
        {
          name: "getBody",
          type: "(slug) => Promise<Block[]>",
          description: "Fetches the text of an entry that has none in `site`. A rejection shows Try again under the sentence. Give those entries `words`, for the reading time."
        },
        {
          name: "onSubscribe",
          type: "(email) => Promise<void>",
          default: "a short pause",
          description: "Puts an address on the list. The page then asks the reader to press the link in the mail, so send one. Reject with an Error to keep the address and show the message."
        },
        {
          name: "onLetter",
          type: "({ email, text, about }) => Promise<void>",
          default: "a short pause",
          description: "Sends a letter; `about` is the first sentence of the entry it answers. Reject to keep it."
        },
        {
          name: "defaultTelling",
          type: "string",
          default: "the first one",
          description: "The introduction shown first, by id."
        },
        {
          name: "defaultOpen",
          type: "string",
          description: "What is open when the address has nothing after #: a slug, or \"all\" for the archive."
        },
        {
          name: "storageKey",
          type: "string | null",
          default: "\"su:personal-site\"",
          description: "Where read entries and an unsent letter are kept in this browser. Null keeps neither. The reader’s text size is remembered apart from it, by Reading Comfort."
        },
        {
          name: "theme / className",
          type: "\"auto\" | \"light\" | \"dark\" / string",
          default: "\"auto\" / -",
          description: "Follows the host page’s theme, or keeps one. Classes for the page root."
        },
        {
          name: "Data",
          type: "personal-site-data.ts",
          description: "RUMEN and the types. Text uses a few marks: *emphasis*, **strong**, `code`, links and [^1]. personal-site-utils.ts holds search, dates and `feedXml(site)`, which writes the RSS feed."
        }
      ]
    }
  ],
  handles: [
    "Opens a post where its sentence stands: the pressed line keeps its place on the screen and the text unfolds under it. Close puts the paragraph back the same way.",
    "Gives every entry an address, so Back, Forward, a new tab and a shared link work. A stranger who lands on a post finds the introduction under it.",
    "Finds words in titles, texts, code and footnotes, without accents, quotes or apostrophes and in the singular or plural, marks them, and shows the words around the first match. A year, a month or a topic counts as a word too.",
    "Keeps 195 entries usable: years to jump to with a count, pieces set heavier than notes, filters by length and topic, and the way back to the row you left.",
    "Says when nothing was found, and whether the filters are the reason.",
    "Puts footnotes in the margin on a wide screen, where the number leads to the note, and under their paragraph on a phone, where it opens the note and brings it into view.",
    "Marks what has been read by colour, and in words for screen readers.",
    "Keeps a letter while it is being written, through a reload or a failed send, and knows which post it answers.",
    "Writes the feed from the same entries, without drafts."
  ],
  states: [
    {
      state: "A sentence is pressed",
      moves: "The text unfolds under it; a line low on the screen moves up to make room",
      timing: "320ms"
    },
    {
      state: "Reading",
      moves: "Seat cloth fills the bar at the top",
      timing: "follows the scroll"
    },
    {
      state: "Another “Who’s asking?”",
      moves: "The paragraph is told anew",
      timing: "at once"
    },
    {
      state: "Reduced motion",
      moves: "No unfolding and no smooth scrolling",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "reading-comfort",
      title: "Reading Comfort",
      note: "Installed with it. Text size and line spacing, remembered."
    },
    {
      slug: "code-block",
      title: "Code Block",
      note: "Installed with it. Code in posts, with a slot for your own highlighter."
    },
    {
      slug: "email-input",
      title: "Email Input",
      note: "Installed with it. Catches a mistyped address."
    },
    {
      slug: "template-magazine",
      title: "Magazine",
      note: "Several writers, issues and subscriptions."
    },
    {
      slug: "template-portfolio",
      title: "Portfolio",
      note: "For work that is looked at."
    }
  ],
  notes: [
    {
      title: "Writing the introduction",
      paragraphs: [
        "Write each post’s `line` so that it can stand alone and says something about you. Five to seven of them, with a few plain words around, are enough. The title and the introduction are then the same sentence, and there is nothing to keep in step."
      ]
    },
    {
      title: "Accessibility",
      paragraphs: [
        "Sentences are links with their length in the name. Opening one moves focus to its heading, and closing it moves focus back to the sentence. Footnote buttons say whether their note is open; in the margin, where every note is open, they move focus to it.",
        "Text size and spacing change the post alone, never the page’s zoom."
      ]
    },
    {
      title: "Addresses and the feed",
      paragraphs: [
        "Entries live after # so that the template works on any static page. For addresses search engines can index, render Post on a route of its own and change `hashOf` and `routeOf`.",
        "`feedXml(site)` returns RSS 2.0 with the full text of the newest twenty entries. The address on the page is only shown, so serve the feed there."
      ]
    },
    {
      title: "Type",
      paragraphs: [
        "Text is set in Charter, with Sitka, Cambria or Georgia where it’s missing. Set `--su-serif` for a font of your own."
      ]
    }
  ],
  whenToUse: [
    "There is more to read than to look at.",
    "People arrive from a link and don’t know whose site it is."
  ],
  whenNotToUse: [
    "Visual work: start from [Portfolio](/docs/template-portfolio).",
    "Several authors: start from [Magazine](/docs/template-magazine)."
  ]
};

export default meta;
