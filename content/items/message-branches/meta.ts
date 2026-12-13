import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "message-branches",
  title: "Message Branches",
  description: "Step through the versions of a message, ‹ 2/3 ›, after a regenerate or an edit. The new version slides in from the side you went and the height eases, so the actions under it never jump.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["Regenerated replies", "Edited questions that branch the conversation", "Comparing drafts of an answer"],
  examples: [{ title: "Message Branches", controls: [], registry: ["message-branches", "message-actions"] }],
  registry: ["message-branches"],
  props: [
    {
      title: "MessageBranches",
      rows: [
        { name: "branches", type: "ReactNode[]", description: "Every version of the message, oldest first." },
        { name: "value / defaultValue / onValueChange", type: "number / number / (v) => void", default: "newest", description: "The version shown, 1-based." },
        { name: "placement", type: "\"above\" | \"below\"", default: "\"below\"", description: "Where the switcher sits." },
        { name: "align", type: "\"start\" | \"end\"", default: "\"start\"", description: "start for assistant replies, end for your own messages." },
        { name: "extra", type: "ReactNode", description: "Beside the switcher, e.g. Message Actions or a model name." },
        { name: "noun", type: "string", default: "\"Response\"", description: "What a version is called in names and announcements: \"Response 2 of 3\"." }
      ]
    },
    {
      title: "BranchSwitcher",
      rows: [
        { name: "value / count / onValueChange", type: "number / number / (v) => void", description: "Just the ‹ 2/3 › control, for a toolbar of your own. Renders nothing below two versions." },
        { name: "noun", type: "string", default: "\"Response\"", description: "Used in the button names and the announcement." }
      ]
    }
  ],
  handles: [
    "Shows one version at a time with a ‹ 2/3 › switcher, starting on the newest unless you say otherwise.",
    "Slides the new version in a few pixels from the side you stepped to, and eases the box to its new height.",
    "Steps with the buttons or with Left and Right Arrow, Home and End anywhere in the switcher.",
    "Keeps the end buttons focusable (aria-disabled) so focus never drops to the page at the first or last version.",
    "Takes a slot beside the switcher for the rest of the action line."
  ],
  states: [
    { state: "Switch version", moves: "New version slides in 10px and fades up", timing: "220ms, ease out" },
    { state: "Different height", moves: "The box eases to the new height", timing: "220ms, ease out" },
    { state: "Reduced motion", moves: "Swaps instantly", timing: "0ms" }
  ],
  worksWith: [
    { slug: "regenerate-menu", title: "Regenerate Menu", note: "Each regenerate adds a version; put the menu in extra." },
    { slug: "message-edit", title: "Message Edit", note: "An edit starts a new branch; pass BranchSwitcher as its extra." },
    { slug: "message-actions", title: "Message Actions", note: "Has its own version switcher; use Message Branches when the versions are not only regenerates." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- The switcher is a named group (\"Response versions\") with Previous and Next buttons.",
        "- Left and Right Arrow, Home and End step through versions while focus is in the group.",
        "- The position is announced politely as \"Response 2 of 3\"."
      ]
    }
  ],
  whenToUse: ["A message that has more than one version: regenerated replies, or a question that was edited and answered again."],
  whenNotToUse: ["Only regenerates under an assistant reply, with copy and thumbs: [Message Actions](/docs/message-actions) has a built-in switcher."]
};

export default meta;
