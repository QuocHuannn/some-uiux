import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-badge",
  title: "Agent Badge",
  description: "The access an AI agent carries, drawn as a badge on a clip: who issued it, the scopes it may use, its spend cap, how long it has left, the key it holds and the last check at its foot; expired or revoked, a stamp crosses it.",
  section: "Blocks",
  category: "Trust & safety",
  usedFor: ["Agent access", "Agent identity", "Scoped keys", "Spend caps", "Revoking access"],
  examples: [{ title: "Agent Badge", controls: ["State", "Active Let through Turned away Expired Revoked"], registry: ["agent-badge"] }],
  registry: ["agent-badge"],
  props: [
    {
      rows: [
        { name: "agent", type: "{ name, role?, avatar? }", description: "Who carries it. avatar is any 48px node, usually an image element." },
        { name: "issuer", type: "string", description: "Who issued it, on the dark band." },
        { name: "scopes", type: "{ id, label, granted }[]", description: "What it may use. Read-only, only granted scopes show." },
        { name: "onScopeToggle", type: "(id) => void", description: "Makes every scope a toggle: granted solid, the rest dashed. Off once expired or revoked." },
        { name: "cap", type: "{ spent, limit, currency? }", description: "A thin meter for the spend cap, in USD unless currency is set." },
        { name: "expires", type: "{ label, left }", description: "Time left: a label and the share of the badge's life left (0 to 1), drawn as a ring." },
        { name: "keyTail / keyPrefix", type: "string / string", default: "- / \"ks_live_\"", description: "The key's last characters, masked between the prefix and them." },
        { name: "state", type: "\"issuing\" | \"active\" | \"checked\" | \"denied\" | \"expired\" | \"revoked\"", default: "\"active\"", description: "Drives the foot line, the punched hole (accent while live) and the stamp." },
        { name: "check", type: "{ tool, ok, at?, reason? }", description: "The last check, for the foot line." },
        { name: "clip / footer", type: "boolean / ReactNode", default: "true / -", description: "The lanyard and clip above; something under the status, such as a Revoke button." },
      ],
    },
  ],
  handles: [
    "Shows who issued the badge and who carries it, with the scopes it may use as chips.",
    "Turns every scope into a toggle when it can be edited: granted solid, the rest dashed.",
    "Draws the spend cap as a thin meter and the time left as a ring.",
    "Masks the key between its prefix and its last characters.",
    "Says the last check at its foot, let through or turned away, as a polite status.",
    "Greys the badge and crosses it with a stamp once it has expired or was revoked.",
  ],
  states: [
    { state: "Scope toggled", moves: "The chip turns solid or dashed", timing: "120ms, ease out" },
    { state: "A check lands", moves: "The foot line changes and settles in", timing: "180ms, ease out" },
    { state: "Spend", moves: "The cap meter fills", timing: "280ms, ease in-out" },
    { state: "Revoked, expired", moves: "The badge greys and a stamp crosses it", timing: "at once" },
  ],
  worksWith: [
    { slug: "agent-policy", title: "Agent Policy", note: "Rules for many agents at once." },
    { slug: "secret-field", title: "Secret Field", note: "Showing or copying the key itself." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "An article named for its agent and issuer. Editable scopes are toggle buttons with aria-pressed.",
        "The foot line is a polite status, so a check is announced once.",
        "The cap is a meter with its values; the key reads as its prefix and \"ending in\" its tail.",
      ],
    },
  ],
  whenToUse: ["Showing what one agent may do, its cap and how long its access lasts, where a person issues, edits or revokes it.", "The hero object of an agent access or identity product: scopes toggled on the badge, the last check at its foot."],
  whenNotToUse: ["Rules for many agents at once: use [Agent Policy](/docs/agent-policy).", "Showing or copying the key itself: use [Secret Field](/docs/secret-field)."],
};

export default meta;
