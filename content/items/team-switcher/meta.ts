import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "team-switcher",
  title: "Team Switcher",
  description: "Switch between teams or workspaces: a trigger with the team's mark, plan and member count, and a menu with roles, a check on the current team, search for long lists, Cmd or Ctrl+1–9 shortcuts, pending invites with Accept, and Create team. Folds to its mark for an icon rail, or opens in the flow as a list.",
  section: "Components",
  category: "Navigation",
  usedFor: [],
  examples: [
    {
      title: "Team Switcher",
      controls: [],
      registry: [
        "team-switcher"
      ],
    },
    {
      title: "Rail and list",
      controls: [],
      registry: [
        "team-switcher"
      ],
    }
  ],
  registry: [
    "team-switcher"
  ],
  props: [
    {
      rows: [
        {
          name: "teams",
          type: "Team[]",
          description: "{ id, name, plan?, role?, members?, description?, src?, icon?, swatch? }. Without src the mark is the swatch (with the icon on it in white) or the initials."
        },
        {
          name: "value / onChange",
          type: "string / (id: string) => void",
          description: "The current team's id, and the pick."
        },
        {
          name: "invites / onAcceptInvite",
          type: "TeamInvite[] / (id) => unknown",
          description: "Pending invitations under the teams, each with Accept. A returned promise keeps a spinner on that row until it settles."
        },
        {
          name: "onCreate",
          type: "() => void",
          description: "Shows a Create row at the bottom; createLabel names it."
        },
        {
          name: "searchThreshold",
          type: "number | false",
          default: "6",
          description: "Above this many teams the menu opens with a search field."
        },
        {
          name: "shortcuts",
          type: "boolean",
          default: "true",
          description: "Cmd (Mac) or Ctrl + 1–9 switch to the first nine teams from anywhere on the page, and the menu shows the keys."
        },
        {
          name: "collapsed",
          type: "boolean",
          default: "false",
          description: "The mark only, for a rail: the team's name is the trigger's accessible name and its tooltip."
        },
        {
          name: "expanded",
          type: "boolean",
          default: "false",
          description: "The list open in the flow as a radiogroup, for a settings page or a wide panel."
        },
        {
          name: "align / side / width",
          type: "\"start\" | \"end\" / \"auto\" | \"bottom\" | \"top\" | \"right\" / number",
          default: "\"start\" / \"auto\" / 288",
          description: "Where the menu opens and how wide it is (never wider than the screen less 16px). A collapsed trigger opens to the right."
        },
        {
          name: "open / onOpenChange",
          type: "boolean / (open: boolean) => void",
          description: "Controls the menu."
        },
        {
          name: "label / groupLabel / invitesLabel",
          type: "string",
          default: "\"Switch team\" / \"Teams\" / \"Invitations\"",
          description: "The menu's accessible name and its two small group labels."
        },
        {
          name: "Keyboard",
          type: "-",
          description: "Focus sits on the list (or the search field) with the active row as aria-activedescendant: arrows, Home, End and type-ahead move, Enter picks, Esc clears the search and then closes, Tab closes."
        }
      ]
    }
  ],
  handles: [
    "Shows the current team as a trigger: its mark, its name, and its plan and member count on a second line.",
    "Opens a menu of teams with your role on each, a check on the current one, and a search field once the list is long.",
    "Lists pending invites with an Accept button that waits for your promise, and a Create row at the bottom.",
    "Switches team with Cmd or Ctrl and a digit from anywhere on the page, and shows the keys in the menu.",
    "Folds to its mark for an icon rail, or shows the list in the flow as a radiogroup."
  ],
  states: [
    {
      state: "Open",
      moves: "The menu fades in; the highlight glides from row to row",
      timing: "120ms ease out; the glide on the spring"
    },
    {
      state: "Switch",
      moves: "The trigger's name and line swap in place; an accepted invite reads Joined before it leaves",
      timing: "the kit's text swap; Joined holds 420ms"
    },
    {
      state: "Reduced motion",
      moves: "Everything changes at once",
      timing: "none"
    }
  ],
  worksWith: [
    { slug: "sidebar", title: "Sidebar", note: "Its switcher row is a Team Switcher." },
    { slug: "user-menu", title: "User Menu", note: "The account beside the team." }
  ],
  notes: [],
  whenToUse: [
    "An app where one person belongs to several teams or workspaces and moves between them.",
    "The top of a sidebar, or an icon rail with collapsed."
  ],
  whenNotToUse: [
    "Switching between views of one team: use [Tabs](/docs/tabs) or [Segmented Control](/docs/segmented-control).",
    "Choosing a value in a form: use [Select](/docs/select) or [Combobox](/docs/combobox)."
  ]
};

export default meta;
