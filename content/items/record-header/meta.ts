import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "record-header",
  title: "Record Header",
  description: "The top of a contact or company record: who it is, where it stands, who owns it, and the three things you do first (email, call, note), with the key facts one glance below.",
  section: "Blocks",
  category: "CRM",
  usedFor: [
    "Contact record",
    "Company record",
    "Account page",
    "Lead drawer",
    "Deal side panel"
  ],
  examples: [
    {
      title: "Record Header",
      controls: [
        "Record: Contact / Company",
        "Stage",
        "Tags",
        "Actions"
      ],
      registry: [
        "record-header"
      ],
    },
    {
      title: "Too many facts",
      controls: [],
      registry: [
        "record-header"
      ],
    }
  ],
  registry: [
    "record-header"
  ],
  props: [
    {
      rows: [
        {
          name: "name",
          type: "string",
          description: "The contact or company name. Used for the initials and the heading."
        },
        {
          name: "kind",
          type: "\"contact\" | \"company\"",
          default: "\"contact\"",
          description: "A company gets a square avatar with one initial and shows `line` instead of role and company."
        },
        {
          name: "role / company",
          type: "string",
          description: "Joined as Role at Company under the name."
        },
        {
          name: "line",
          type: "string",
          description: "Replaces the line under the name."
        },
        {
          name: "image",
          type: "string",
          description: "A photo or logo URL. Initials show without it or if it fails to load."
        },
        {
          name: "stage",
          type: "{ label, tone? }",
          description: "A badge beside the name. tone is a Badge tone, default accent."
        },
        {
          name: "owner",
          type: "{ name, src? }",
          description: "Who owns the record. Shown first in the facts row."
        },
        {
          name: "tags",
          type: "string[]",
          description: "Small tags under the line."
        },
        {
          name: "email / phone",
          type: "string",
          description: "Draw the Email and Call buttons as mailto: and tel: links. An invalid value draws no button."
        },
        {
          name: "onNote",
          type: "() => void",
          description: "Draws the Note button and calls it on click."
        },
        {
          name: "actions",
          type: "ReactNode",
          description: "Extra buttons after the quick actions."
        },
        {
          name: "facts / maxFacts",
          type: "{ label, value, href? }[] / number",
          default: "- / 5",
          description: "The key facts row. href is followed only if it is http, https, mailto, tel or a path on the site."
        },
        {
          name: "as",
          type: "\"h1\" | \"h2\" | \"h3\"",
          default: "\"h1\"",
          description: "Heading level of the name."
        }
      ]
    }
  ],
  handles: [
    "Shows who or what the record is: a photo, logo or initials, the name, and a line under it (a role at a company, or an industry and city).",
    "Puts the stage next to the name as a badge, and the tags under the line.",
    "Offers the quick actions: Email and Call are links that open the mail or phone app, Note calls your composer. A button is drawn only for a valid address or number.",
    "Closes with a row of key facts, the owner first, such as last touch, open deal and source. Past the limit the rest sit behind a +N more tooltip.",
    "Stacks on a phone: the actions go under the name and the facts take two columns."
  ],
  states: [
    {
      state: "No picture",
      moves: "Initials in the avatar (one letter for a company)",
      timing: "none"
    },
    {
      state: "No email or phone",
      moves: "The Email or Call button is not drawn",
      timing: "none"
    },
    {
      state: "Facts over the limit",
      moves: "The extra facts move into a +N more tooltip",
      timing: "120ms fade, ease out"
    },
    {
      state: "Hover and focus on actions",
      moves: "Standard button states",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Nothing moves in this block",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "avatar",
      title: "Avatar",
      note: "The picture, logo or initials, and the owner chip."
    },
    {
      slug: "badge",
      title: "Badge",
      note: "The stage next to the name."
    },
    {
      slug: "tag",
      title: "Tag",
      note: "The tags under the line."
    }
  ],
  notes: [],
  whenToUse: [
    "The top of a contact or company page in a CRM or an account view.",
    "The header of a side panel that opens when a row is clicked."
  ],
  whenNotToUse: [
    "A person in a list or a comment: use [Avatar](/docs/avatar).",
    "A page title with breadcrumbs and no record: use [Page Header](/docs/page-header)."
  ]
};

export default meta;
