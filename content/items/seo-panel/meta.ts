import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "seo-panel",
  title: "SEO Panel",
  description: "What a post looks like in search and when it is shared, and a scored checklist with fix suggestions. The suggestions come from an async callback you supply, with loading, error and undo built in.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [
    "Search preview",
    "Social card preview",
    "Publish checklist",
    "Content QA"
  ],
  examples: [
    {
      title: "SEO Panel",
      controls: [
        "Fail the next suggestion",
        "Use a strong post Use a weak post"
      ],
      registry: [
        "seo-panel"
      ],
    },
    {
      title: "On a phone",
      controls: [],
      registry: [
        "seo-panel"
      ],
    }
  ],
  registry: [
    "seo-panel"
  ],
  props: [
    {
      rows: [
        {
          name: "input",
          type: "SeoInput",
          description: "title, description, slug, body (Markdown), and optionally hasCover and coverAlt. Controlled: the panel scores again as it changes."
        },
        {
          name: "onSuggest",
          type: "(check, input, signal?) => Promise<string>",
          description: "Returns a fix: the new text for title, description and slug, or a sentence of advice for headings, alt text and links. A rejection shows its message with Try again. Without it there are no suggest buttons."
        },
        {
          name: "onApply",
          type: "(field, value) => void",
          description: "A suggestion was accepted: write it to the post. Called again with the old value on Undo. Only title, description and slug have a field."
        },
        {
          name: "siteUrl / siteName",
          type: "string",
          default: "\"example.com\" / \"Example\"",
          description: "Shown in the search and social previews."
        },
        {
          name: "image",
          type: "{ url, alt? }",
          description: "The social image, usually the post cover."
        },
        {
          name: "seoChecks / seoScore",
          type: "(input) => SeoCheck[] / (checks) => number",
          description: "The same checks as plain functions, for a publish guard or a CI step."
        }
      ]
    }
  ],
  handles: [
    "Shows the post as a search result and as a shared link, from its title, description, slug and cover.",
    "Scores the post out of 100 from six checks: title length, description, slug, headings, image alt text and links. A pass counts one, a warning half.",
    "Asks an async callback for a fix to any check that is not a pass, with a loading state, an error with Try again, Apply and Reject, and Undo after Apply.",
    "Hands every applied value back to your code. It never writes to the post itself.",
    "Reads the checks from the Markdown body, so it needs no editor: headings, images with and without alt text, internal and external links."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The score and checks paint as they are",
      timing: "none"
    },
    {
      state: "Ask for a fix",
      moves: "The suggestion folds open under the check, first as a loading line",
      timing: "180ms, ease out"
    },
    {
      state: "Apply, Reject, Undo",
      moves: "The suggestion folds shut",
      timing: "120ms, ease out"
    },
    {
      state: "Score changes",
      moves: "The ring moves to the new value",
      timing: "280ms, ease in-out"
    },
    {
      state: "Reduced motion",
      moves: "Everything changes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "post-editor",
      title: "Post Editor",
      note: "Fits in its third tab through the seo prop."
    },
    {
      slug: "media-library",
      title: "Media Library",
      note: "Where a cover's alt text is written."
    }
  ],
  notes: [],
  whenToUse: [
    "Checking a post before it goes out: a search result and social card preview, a scored checklist and suggested fixes.",
    "A side panel next to an editor."
  ],
  whenNotToUse: [
    "Writing the post itself: use [Post Editor](/docs/post-editor)."
  ]
};

export default meta;
