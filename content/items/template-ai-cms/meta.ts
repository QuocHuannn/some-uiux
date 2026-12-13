import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-ai-cms",
  title: "AI CMS",
  description: "The back office of a content site that uses AI, on the App Shell: a posts table with bulk publish, an editor with a writing assistant and an SEO panel, a media library with AI alt text and a revision history. Every AI call is a function you replace.",
  section: "Templates",
  category: "CMS apps",
  usedFor: [
    "Blog or docs back office",
    "AI writing assistant in an editor",
    "Editorial workflow",
    "Media library with alt text",
    "SEO checklist before publishing"
  ],
  examples: [
    {
      title: "AI CMS",
      controls: [],
      registry: [
        "template-ai-cms"
      ],
    }
  ],
  registry: [
    "template-ai-cms"
  ],
  props: [
    {
      rows: [
        {
          name: "posts",
          type: "Post[]",
          default: "a fictional set",
          description: "The posts of the table."
        },
        {
          name: "assets",
          type: "MediaAsset[]",
          default: "generated pictures",
          description: "The media of the library and of the cover picker."
        },
        {
          name: "renderHistory",
          type: "({ draft, postId }) => ReactNode",
          default: "Revision history",
          description: "Replaces the content of the History sheet."
        },
        {
          name: "layout",
          type: "\"page\" | \"fill\"",
          default: "\"page\"",
          description: "page: the window scrolls and the sidebar and topbar stick. fill: the page fills its parent and the main column scrolls."
        },
        {
          name: "embedded",
          type: "boolean",
          default: "false",
          description: "For a page shown inside another page: no second main or aside landmark."
        },
        {
          name: "labelPrefix",
          type: "string",
          description: "Prefixes the shell's landmark names so several previews on one page stay unique."
        },
        {
          name: "AI calls",
          type: "demoAssist, demoSuggest, onGenerateAlt",
          description: "Stand-ins at the top of the file that wait a moment and answer. Replace each with a request to your own endpoint."
        }
      ]
    }
  ],
  handles: [
    "Lays out a content site's back office on the App Shell: a sidebar with Posts and Media, a posts table, an editor page and a media page.",
    "Lists posts with status, author, tags and last edit, filters them with chips and publishes, schedules or archives the selected ones through one callback.",
    "Opens a post in an editor with a toolbar, a Markdown body, a side panel for cover, slug, description, tags and publish time, and an autosave indicator.",
    "Works on selected text with a writing assistant (rewrite, shorten, continue) that shows a diff, then Accept or Undo, and scores the post with an SEO panel that suggests fixes.",
    "Keeps the media in a library where AI writes alt text for each picture, and shows the saved versions of a post in a sheet, with Restore.",
    "Fetches nothing: every AI call and every save is a function at the top of the file that you replace with your own request."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing moves; the table and the editor paint as they are",
      timing: "none"
    },
    {
      state: "Open a post",
      moves: "The editor replaces the table at once",
      timing: "none"
    },
    {
      state: "Assistant answers",
      moves: "The diff card rises in with a short fade",
      timing: "180ms, ease out"
    },
    {
      state: "History",
      moves: "The sheet slides in from the right",
      timing: "280ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Everything changes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "app-shell",
      title: "App Shell",
      note: "The frame: sidebar with counts, topbar and breadcrumb."
    },
    {
      slug: "content-table",
      title: "Content Table",
      note: "The posts list."
    },
    {
      slug: "post-editor",
      title: "Post Editor",
      note: "The writing page, with the assistant."
    },
    {
      slug: "seo-panel",
      title: "SEO Panel",
      note: "The SEO tab of the editor."
    },
    {
      slug: "media-library",
      title: "Media Library",
      note: "The media page and the cover picker."
    },
    {
      slug: "revision-history",
      title: "Revision History",
      note: "The History sheet."
    }
  ],
  notes: [],
  whenToUse: [
    "The back office of a content site that uses AI: posts with bulk publish, an editor with a writing assistant and an SEO score, and a media library with AI alt text.",
    "A starting point for a CMS where every AI call is your own endpoint."
  ],
  whenNotToUse: [
    "A money page for an AI product: use [Spend Overview](/docs/template-spend-overview).",
    "Just the posts list: use [Content Table](/docs/content-table)."
  ]
};

export default meta;
