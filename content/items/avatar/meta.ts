import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "avatar",
  title: "Avatar",
  description: "People, agents and tools: a photo, a logo or initials, with presence, a badge and a verified mark. Group them with +N, fan the group apart under the pointer, or pair one with a name.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Agent and teammate faces",
    "Workspace logos",
    "Run owners",
    "Presence in a session",
    "Reviewer stacks"
  ],
  examples: [
    {
      title: "Avatar",
      controls: [],
      registry: [
        "avatar"
      ],
    },
    { title: "Fanned group", controls: [], registry: ["avatar"] }
  ],
  registry: [
    "avatar"
  ],
  props: [
    {
      rows: [
        {
          name: "label",
          type: "string",
          description: "Name for initials and the accessible name. Status and verified are appended (\"Noor Haddad, online\")."
        },
        {
          name: "src",
          type: "string",
          description: "Photo. Fades in over the fallback; if it fails to load, falls back to icon, then initials, then a person glyph."
        },
        {
          name: "icon",
          type: "ReactNode",
          description: "Logo or glyph shown instead of initials."
        },
        {
          name: "size",
          type: "\"xs\" | \"sm\" | \"md\" | \"lg\" | \"xl\" | \"2xl\"",
          default: "\"md\"",
          description: "20, 24, 32, 44, 56 or 72px, with matching type and corner radius."
        },
        {
          name: "shape",
          type: "\"square\" | \"circle\"",
          default: "\"square\"",
          description: "Rounded square for agents and tools, circle for people."
        },
        {
          name: "hue",
          type: "string",
          description: "Tint for glyphs and initials, e.g. an agent colour."
        },
        {
          name: "status",
          type: "\"online\" | \"busy\" | \"away\" | \"offline\"",
          description: "Presence dot on the bottom-right (top-right when there is a badge)."
        },
        {
          name: "badge",
          type: "ReactNode",
          description: "Small mark on the bottom-right, e.g. a company or model logo."
        },
        {
          name: "verified",
          type: "boolean",
          default: "false",
          description: "Check mark on the corner when there is no badge."
        },
        {
          name: "ring",
          type: "boolean",
          default: "false",
          description: "Ring in the surface colour; AvatarGroup sets it. Dot, badge and ring use --avatar-ring (default var(--background))."
        },
        {
          name: "decorative",
          type: "boolean",
          default: "false",
          description: "Hide from assistive tech when the name is already next to it."
        },
        {
          name: "AvatarGroup.max",
          type: "number",
          description: "Show at most this many; the rest fold into \"+N\" with a tooltip listing them."
        },
        {
          name: "AvatarGroup.size / shape",
          type: "AvatarSize / shape",
          default: "\"md\" / \"circle\"",
          description: "Applied to every avatar in the group."
        },
        {
          name: "AvatarGroup.label",
          type: "string",
          default: "\"N people\"",
          description: "Accessible name of the group."
        },
        {
          name: "AvatarGroup.onAdd",
          type: "() => void",
          description: "Shows a dashed + button at the end; addLabel (default \"Add people\") names it."
        },
        {
          name: "AvatarGroup.stack",
          type: "\"end\" | \"start\"",
          default: "\"end\"",
          description: "Which end sits on top. \"start\" puts the first avatar on top, so the first person (an owner, the assignee) reads in full."
        },
        {
          name: "AvatarGroup.decorative",
          type: "boolean",
          default: "false",
          description: "Pure decoration, e.g. faces beside a count: hidden from assistive tech, no group name, no hover lift, no +N and no add button."
        },
        {
          name: "AvatarLabel.description",
          type: "ReactNode",
          description: "Supporting line under the name. AvatarLabel takes size sm | md | lg plus every Avatar prop."
        },
        {
          name: "loading",
          type: "\"lazy\" | \"eager\"",
          description: "The photo's loading: \"lazy\" for avatars far down a page or in a long list."
        },
        {
          name: "tooltips (group)",
          type: "boolean",
          default: "false",
          description: "Each avatar's label in a tooltip on hover and keyboard focus."
        },
        {
          name: "fan (group)",
          type: "boolean",
          default: "false",
          description: "Parts the stack around the avatar under the pointer (or keyboard focus, with tooltips): the ones before slide back, the ones after slide on, and it lifts on top. Off under reduced motion."
        }
      ]
    }
  ],
  handles: [
    "Falls back from the photo in `src` to an `icon`, then to initials taken from `label` (\"Noor Haddad\" gives \"NH\"), and `initials` overrides the letters.",
    "Draws a presence dot from `status` (online, offline, busy, away) and puts it in the accessible name, as in \"Noor Haddad, online\".",
    "Adds a corner `badge` for a model or company mark, which moves the status dot to the top, or a `verified` check that is announced as \"verified\".",
    "Comes in six sizes from `xs` to `2xl` and two shapes, square or circle, with a `hue` prop to tint glyphs and initials per agent.",
    "Stacks avatars in AvatarGroup with a separating ring, folds the overflow into a \"+N\" chip that lists the hidden names, and never folds a single item.",
    "Offers an add button on AvatarGroup through `onAdd` and `addLabel`, and a `decorative` flag that hides the avatar when the name is already beside it.",
    "Fans a group apart with `fan`: neighbours part on a spring so the face you point at or Tab to shows in full while the row keeps its width; right-to-left pages part the other way."
  ],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
