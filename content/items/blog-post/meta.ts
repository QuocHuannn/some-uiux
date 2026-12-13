import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "blog-post",
  title: "Blog Post",
  description: "A post page with our article typography for headings, lists, quotes, code, callouts, images and tables, a sticky table of contents that follows the reader, a reading-progress bar, Copy link and share, and previous, next and related posts.",
  section: "Blocks",
  category: "Content",
  usedFor: [
    "Engineering article",
    "Release write-up",
    "Long-form guide",
    "Related reading"
  ],
  examples: [
    {
      title: "Blog Post",
      controls: [],
      registry: [
        "blog-post"
      ],
    }
  ],
  registry: [
    "blog-post"
  ],
  props: [
    {
      rows: [
        {
          name: "title / lead",
          type: "string / ReactNode",
          description: "The heading (h1) and the line under it."
        },
        {
          name: "author / date / minutes / tags",
          type: "ContentAuthor / date / number / string[]",
          description: "Reading time is worked out from blocks when you leave it out."
        },
        {
          name: "cover",
          type: "{ src?, alt?, hue? }",
          description: "Wide cover under the header."
        },
        {
          name: "blocks",
          type: "ProseBlock[]",
          description: "The article: h2, h3, p, ul, ol, quote, code (JSON is coloured), callout, image with caption, table."
        },
        {
          name: "children / toc",
          type: "ReactNode / TocItem[]",
          description: "Your own content instead of blocks, with its table of contents."
        },
        {
          name: "url / shareLinks",
          type: "string / boolean",
          default: "current page / true",
          description: "For Copy link and the share links (X, LinkedIn). The system share sheet shows where the browser has one."
        },
        {
          name: "prev / next / back",
          type: "{ title, href?, onClick? }",
          description: "Links to neighbours and to the index."
        },
        {
          name: "related / onSelectRelated",
          type: "BlogPostSummary[] / (post) => void",
          description: "Up to three related posts at the end."
        }
      ]
    }
  ],
  handles: [
    "Renders a post header with a back link, tags, title, lead, author, date and reading time, plus an optional wide cover.",
    "Reads the article from blocks, or from your own children inside the prose styles, and works the reading time out of the blocks when minutes is not set.",
    "Builds a sticky On this page contents from the headings and marks the one nearest the top with aria-current.",
    "Draws a 2px reading-progress bar that sticks to the top of the viewport and reports its value as a progressbar.",
    "Offers Copy link with a short confirmation, the system Share button where the browser has one, and X and LinkedIn links from url.",
    "Ends with previous and next links and up to three related posts as PostCards."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The post paints with the bar at zero",
      timing: "none"
    },
    {
      state: "Scrolling",
      moves: "The progress bar grows with the article",
      timing: "120ms, ease out"
    },
    {
      state: "Active heading",
      moves: "The contents link and its rule change colour",
      timing: "120ms, ease out"
    },
    {
      state: "Copy link",
      moves: "The label reads Link copied for a moment",
      timing: "none"
    },
    {
      state: "Previous and next hover",
      moves: "The card background shifts",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The bar follows the scroll at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "blog-grid",
      title: "Blog grid",
      note: "Installed with it. Related posts are its PostCard."
    },
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. Copy link and Share are small Buttons."
    },
    {
      slug: "newsletter",
      title: "Newsletter",
      note: "Pairs with it: place the card variant after the article body."
    }
  ],
  notes: [],
  whenToUse: [
    "A long article that needs a table of contents and reading progress.",
    "Posts with code, callouts, images and tables in one consistent style."
  ],
  whenNotToUse: [
    "Short help answers with feedback: use [Help Center](/docs/help-center).",
    "A list of posts: use [Blog Grid](/docs/blog-grid)."
  ]
};

export default meta;
