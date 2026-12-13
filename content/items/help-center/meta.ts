import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "help-center",
  title: "Help Center",
  description: "A help center: a search hero, category cards with article counts, popular articles, and article pages with breadcrumbs, “Was this helpful?” feedback and related articles, plus a contact card.",
  section: "Blocks",
  category: "Content",
  usedFor: [],
  examples: [
    {
      title: "Help Center",
      controls: [],
      registry: [
        "help-center"
      ],
    }
  ],
  registry: [
    "help-center"
  ],
  props: [
    {
      rows: [
        {
          name: "categories",
          type: "HelpCategory[]",
          description: "{ id, title, description?, icon? }. Cards show how many articles each has."
        },
        {
          name: "articles",
          type: "HelpArticle[]",
          description: "{ id, category, title, summary?, blocks, popular?, updated? }. Popular ones are listed on the home view."
        },
        {
          name: "title / description / placeholder",
          type: "ReactNode / ReactNode / string",
          default: "\"How can we help?\"",
          description: "The search hero."
        },
        {
          name: "view / onViewChange",
          type: "HelpView",
          default: "home",
          description: "home, category or article. Controlled for routing, or left to the component."
        },
        {
          name: "onFeedback",
          type: "(articleId, helpful, comment?) => void",
          description: "Was this helpful? No asks what was missing (optional)."
        },
        {
          name: "contact",
          type: "{ title, text?, label, href?, onClick? }",
          description: "The contact card at the end of every view."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A support site: categories, popular articles and searchable answers.",
    "Collecting whether an answer helped, and what was missing."
  ],
  whenNotToUse: [
    "A short list of questions on a marketing page: use [FAQ Section](/docs/faq-section).",
    "Long-form posts: use [Blog Post](/docs/blog-post)."
  ]
};

export default meta;
