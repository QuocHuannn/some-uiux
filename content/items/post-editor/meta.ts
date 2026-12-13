import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "post-editor",
  title: "Post Editor",
  description: "The page a writer lives in: a title and a Markdown body with a toolbar, a side panel for cover, slug, description, tags and publish time, an assistant for the selected text, autosave and a publish bar. Controlled: you own the draft, the save, the publish and the model.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [
    "Writing a post",
    "CMS editor",
    "Blog admin",
    "Documentation drafts"
  ],
  examples: [
    {
      title: "Post Editor",
      controls: [
        "Fail the next assistant call Fail the next publish Autosave is offline",
        "Start over"
      ],
      registry: [
        "post-editor"
      ],
    },
    {
      title: "A new post",
      controls: [],
      registry: [
        "post-editor"
      ],
    },
    {
      title: "On a phone",
      controls: [],
      registry: [
        "post-editor"
      ],
    }
  ],
  registry: [
    "post-editor"
  ],
  props: [
    {
      rows: [
        {
          name: "draft / onDraftChange",
          type: "PostDraft / (next) => void",
          description: "title, slug, description, body (Markdown), tags, cover (a Media library asset or null) and scheduledAt (epoch ms or null). Every edit calls onDraftChange with the whole next draft."
        },
        {
          name: "status",
          type: "PostStatus",
          default: "\"draft\"",
          description: "Draws the badge. A published post's button reads Update, a post with a publish time reads Schedule."
        },
        {
          name: "saveState / savedAt / onRetrySave",
          type: "SaveState / number | null / () => void",
          description: "The autosave indicator. useAutosave(draft, save) returns all three."
        },
        {
          name: "onPublish",
          type: "(draft) => Promise | void",
          description: "The publish button. Pending until it settles; a rejection shows its message under the bar. The button is off while the title, slug or body is missing, and says which."
        },
        {
          name: "assist",
          type: "RespondFn",
          description: "The model call, the same contract as the Writing assistant's respond. A rewrite returns the whole new text. Without it the Assist tab is hidden."
        },
        {
          name: "suggestions",
          type: "WritingSuggestion[]",
          default: "Rewrite, Shorten, Continue",
          description: "The chips under the assistant's greeting."
        },
        {
          name: "assets / assetsLoading / onUpload",
          type: "MediaAsset[] / boolean / (files) => void",
          description: "For the cover picker."
        },
        {
          name: "tagOptions",
          type: "string[]",
          description: "Tags the site already uses, offered while typing."
        },
        {
          name: "seo",
          type: "ReactNode",
          description: "Adds an SEO tab and a live SEO score in the header. Pass the SEO panel."
        },
        {
          name: "suggestNext",
          type: "(text, { signal }) => Promise<string | null>",
          description: "Ghost text: the next words, asked for a moment after the person stops typing at the end. Tab takes it all, Ctrl or Cmd with Right one word, Esc drops it."
        },
        {
          name: "aiCommand / aiName",
          type: "(command, { text, signal }) => Promise<string> / string",
          default: "- / Margin",
          description: "The co-writer. Type / on a new line for Continue writing, Summarise, Change tone and Translate. The answer is written out token by token and then shown as tracked changes to accept or reject one by one."
        },
        {
          name: "defaultRun",
          type: "{ command, original? }",
          description: "Opens the page with the co-writer already at work, for a first screen that shows it."
        },
        {
          name: "underlines",
          type: "boolean",
          default: "false",
          description: "Underlines sentences over 32 words and words written twice. Hover one for the reason and a one-click fix."
        },
        {
          name: "preflight",
          type: "boolean",
          default: "false",
          description: "Publish first opens a checklist (SEO score, alt text, publish time) and publishes from there."
        },
        {
          name: "useAutosave",
          type: "(value, save, { delay?, enabled? })",
          default: "delay 1200",
          description: "Saves after a pause, ignores the first render and a save that a newer one overtook."
        }
      ]
    }
  ],
  handles: [
    "Edits the title and a Markdown body in the Prompt editor (Tiptap), with a toolbar for bold, italic, heading, list and quote.",
    "Keeps cover, slug, description, tags and publish time in a side panel. The slug follows the title until the person writes their own.",
    "Picks the cover from the Media library in pick mode: you pass the assets and an upload handler.",
    "Works with the Writing assistant on the selected text: Rewrite, Shorten and Continue, a diff before anything changes, Accept to put it in and Undo to take it out. A failed call shows an error with Retry.",
    "Shows the autosave state (Saving, Saved 2m ago, Not saved with Retry) and a publish bar whose button reads Publish, Schedule or Update and names what is missing while it is off.",
    "Fits a phone with Write, Details, Assist and SEO as tabs, and a second column on a wide block."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The draft paints as it is",
      timing: "none"
    },
    {
      state: "Typing, formatting",
      moves: "Nothing moves. The save text changes",
      timing: "none"
    },
    {
      state: "Autosave",
      moves: "Saving, then Saved, as text. An error turns it red with Retry",
      timing: "none"
    },
    {
      state: "Assistant answers",
      moves: "The diff card rises in with a short fade",
      timing: "180ms, ease out"
    },
    {
      state: "Publish",
      moves: "The button shows a pending state until onPublish settles",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Everything changes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "prompt-editor",
      title: "Prompt Editor",
      note: "The body, with a handle for the toolbar and the selection."
    },
    {
      slug: "writing-assistant",
      title: "Writing Assistant",
      note: "The Assist tab."
    },
    {
      slug: "media-library",
      title: "Media Library",
      note: "The cover picker."
    },
    {
      slug: "seo-panel",
      title: "SEO Panel",
      note: "The SEO tab, through the seo prop."
    },
    {
      slug: "content-table",
      title: "Content Table",
      note: "Where a post is opened from."
    }
  ],
  notes: [],
  whenToUse: [
    "The page where a post is written: title, Markdown body, cover, slug, tags, schedule and an assistant for the selected text.",
    "An editor that autosaves and has a publish bar."
  ],
  whenNotToUse: [
    "A single prompt field for a model: use [Prompt Editor](/docs/prompt-editor).",
    "Listing many posts: use [Content Table](/docs/content-table)."
  ]
};

export default meta;
