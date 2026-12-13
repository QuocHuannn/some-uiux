import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "permission-grant",
  title: "Permission Grant",
  description: "A request for a standing capability, the way an app asks for access: who asks, what for, exactly what an allow lets it do, and how long to allow it for (once, this session or always). High-risk access never offers Always.",
  section: "Blocks",
  category: "Trust & safety",
  usedFor: [],
  examples: [
    {
      title: "Permission Grant",
      controls: ["Risk", "Low Medium High"],
      registry: ["permission-grant"],
    }
  ],
  registry: ["permission-grant"],
  props: [
    {
      rows: [
        { name: "capability", type: "ReactNode", description: "What it asks to be able to do: “Read your calendar”." },
        { name: "requester / requesterIcon", type: "string / ReactNode", description: "Who asks. The mark defaults to the requester's initials." },
        { name: "reason", type: "ReactNode", description: "Why it asks, in its own words." },
        { name: "reach", type: "string[]", description: "What an allow lets it do, one line each. Include what it cannot do when that reassures." },
        { name: "resource", type: "string", description: "The exact target in mono: an account, a folder, a host." },
        { name: "risk", type: "\"low\" | \"medium\" | \"high\"", default: "\"low\"", description: "Medium and high show a tag; high also drops Always and says why." },
        { name: "scopes / defaultScope", type: "GrantScope[] / GrantScope", default: "all / \"session\"", description: "Which lengths the segmented control offers: \"once\", \"session\", \"always\"." },
        { name: "status / defaultStatus", type: "\"pending\" | GrantScope | \"denied\"", default: "\"pending\"", description: "Controlled or not. Decided cards show a receipt instead of the buttons." },
        { name: "onDecide", type: "(decision) => void", description: "Allow (with the chosen length) or \"denied\"." },
        { name: "onRevoke", type: "() => void", description: "Adds Revoke to an allowed card and Change to a denied one; both bring the buttons back." }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- The card is a section labelled by the capability. The length is a radio group (arrow keys), then Deny and Allow.",
        "- After a decision the buttons go away, so focus moves to the receipt's Revoke (or to the receipt itself), and the receipt is a status that is announced. Revoke brings focus back to Allow.",
        "- Risk is written out (“High risk”), not only coloured. On touch screens the buttons are 44px tall."
      ]
    }
  ],
  whenToUse: [
    "An agent or a connected tool needs a capability it will use more than once: reading a calendar, sending mail, running commands.",
    "Letting people choose how long access lasts instead of a yes or no."
  ],
  whenNotToUse: [
    "Approving one specific action with its preview: use [Approval prompt](/docs/approval-prompt).",
    "Setting standing rules for every tool at once: use [Agent Policy](/docs/agent-policy)."
  ]
};

export default meta;
