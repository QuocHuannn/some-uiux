import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "changelog-feed",
  title: "Changelog Feed",
  description: "Version entries with a date and New, Improved, Fixed or Breaking tags, each with rich content, media and links. Filter by tag, link your RSS feed, and show the latest in a compact What's new list.",
  section: "Blocks",
  category: "Content",
  usedFor: [
    "Product changelog",
    "Model release notes",
    "What's new popover",
    "Releases by version"
  ],
  examples: [
    {
      "title": "Changelog Feed",
      "controls": [],
      "registry": [
        "changelog-feed"
      ],
    },
    {
      "title": "Releases",
      "controls": [],
      "registry": [
        "changelog-feed"
      ],
    },
    {
      "title": "What's new",
      "controls": [],
      "registry": [
        "changelog-feed"
      ],
    }
  ],
  registry: [
    "changelog-feed"
  ],
  props: [
    {
      rows: [
        {
          name: "entries",
          type: "ChangelogEntry[]",
          description: "Newest first: { id, version?, date, title, badge? (a small mark after the title, e.g. a plan star), tags: (new | improved | fixed | breaking)[], summary?, blocks? or body?, media?, links?, href? }."
        },
        {
          name: "title / description",
          type: "ReactNode",
          default: "\"Changelog\"",
          description: "The header."
        },
        {
          name: "filter",
          type: "boolean",
          default: "true",
          description: "Chips for the tags that are used."
        },
        {
          name: "rssHref / actions",
          type: "string / ReactNode",
          description: "An RSS link, and anything else for the header (a Subscribe form)."
        },
        {
          name: "layout",
          type: "\"stack\" | \"timeline\"",
          default: "\"stack\"",
          description: "\"timeline\" is built to skim: a version rail beside the releases (a select on narrow containers), a dot per release, each release's new parts as chips, the full list of changes behind a disclosure."
        },
        {
          name: "stats",
          type: "{ value, label }[]",
          description: "Timeline: a one-line summary under the description, e.g. [{ value: 412, label: \"components\" }]."
        },
        {
          name: "stickyTop",
          type: "number",
          default: "0",
          description: "Timeline: the height of a sticky header above the page; the phone select and the rail sit under it."
        },
        {
          name: "maxParts",
          type: "number",
          default: "10",
          description: "Timeline: part chips a release shows before \"Show all N\"."
        },
        {
          name: "partsNote",
          type: "(parts) => ReactNode",
          description: "Timeline: a line under a release's chips, e.g. \"3 Free, 9 Pro\"."
        }
      ]
    },
    {
      title: "Releases",
      rows: [
        {
          name: "releases",
          type: "ChangelogRelease[]",
          description: "Newest first: { version, date, title?, summary?, entries: ChangelogEntry[] }. Each entry is grouped under its first tag."
        },
        {
          name: "entry.note / entry.links",
          type: "{ title?, text } / { label, href }[]",
          description: "A quiet callout under the text (a migration note), and the names it is about as a list."
        },
        {
          name: "flags",
          type: "{ flag, label }[]",
          default: "[]",
          description: "Extra filter chips that match entries by their flags, e.g. Pro."
        },
        {
          name: "maxLinks",
          type: "number",
          default: "6",
          description: "Names an entry lists before \"and N more\"."
        },
        {
          name: "filter / rssHref / actions",
          type: "boolean / string / ReactNode",
          default: "true / - / -",
          description: "The chip row: filters on the left, RSS and anything else on the right."
        },
        {
          name: "Layout",
          type: "-",
          description: "On containers 880px and wider the release header is a sticky rail beside its changes; narrower, it sits above them."
        }
      ]
    },
    {
      title: "What's new (compact)",
      rows: [
        {
          name: "entries / max",
          type: "ChangelogEntry[] / number",
          default: "- / 4",
          description: "The latest entries."
        },
        {
          name: "seenId",
          type: "string",
          description: "The newest entry this reader has seen. Newer ones get a dot and count as new."
        },
        {
          name: "allHref / onSelect",
          type: "string / (entry) => void",
          description: "View all, and what an entry does."
        }
      ]
    }
  ],
  handles: [
    "Lists entries newest first with a date and version in a sticky left column, and one entry per row with its tags, title, summary and details.",
    "Tags each entry as New, Improved, Fixed or Breaking, and builds filter chips only for the tags in use, each with its count.",
    "Shows the date and version once when consecutive entries share a version, so one release reads as one block.",
    "Renders details from blocks or your own body, with media and a caption, a list of links and a quiet note for upgrade steps.",
    "Includes ChangelogCompact for a popover or sidebar, which counts entries after seenId and marks them with a dot and a \"2 new\" badge.",
    "Includes ChangelogReleases, which groups each release's changes under Breaking, New, Improved and Fixed, adds flag chips such as Pro, and links an RSS feed from rssHref."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The entries paint as they are",
      timing: "none"
    },
    {
      state: "Tag filter",
      moves: "The list changes at once and the count is announced",
      timing: "none"
    },
    {
      state: "Compact row hover",
      moves: "The row background shifts",
      timing: "120ms, ease out"
    },
    {
      state: "Unread dot",
      moves: "The dot is filled for new entries and clear for seen ones",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The row background changes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "toggle-group",
      title: "Toggle group",
      note: "Installed with it. The tag and flag chips are pressed-state Toggles."
    },
    {
      slug: "changelog-timeline",
      title: "Changelog timeline",
      note: "Pairs with it: the timeline shows the same entries as a rail, and shares the tag pill colours."
    },
    {
      slug: "newsletter",
      title: "Newsletter",
      note: "Pairs with it: pass a subscribe form to actions to sit beside the RSS link."
    }
  ],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
