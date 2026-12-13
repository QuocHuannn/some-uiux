import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "guardrail-notice",
  title: "Guardrail Notice",
  description: "The in-chat notice for a guardrail that stepped in: blocked, partly removed, changed or let through with a warning. It names the rule, says why in plain words, offers requests that would pass, and lets the person ask for a review.",
  section: "Blocks",
  category: "Trust & safety",
  usedFor: [],
  examples: [
    {
      title: "Guardrail Notice",
      controls: ["Action", "Blocked Redacted Changed Warned"],
      registry: ["guardrail-notice"],
    }
  ],
  registry: ["guardrail-notice"],
  props: [
    {
      rows: [
        { name: "action", type: "\"blocked\" | \"redacted\" | \"modified\" | \"warned\"", default: "\"blocked\"", description: "Sets the glyph, the tone (red, amber, sky, amber) and the line above the title." },
        { name: "title", type: "ReactNode", description: "What happened, from the assistant's side: “I can't look up a person's home address”." },
        { name: "explanation", type: "ReactNode", description: "Why, in a sentence or two. Say what is still possible, not only what is not." },
        { name: "policy", type: "string | { label, href? }", description: "The rule that fired, in mono at the top right; with href it links to the policy page." },
        { name: "categories", type: "GuardrailCategory[]", description: "{ label, detail?, severity? } behind “What triggered this”. Severity shows as Low, Medium or High with bars." },
        { name: "alternatives / onPick", type: "string[] / (alternative) => void", description: "Requests that would pass, under “Try instead”. With onPick each is a button (put it in the composer or send it)." },
        { name: "onRequestReview", type: "() => void | Promise", description: "Adds “Ask for a review”. A promise shows the request being sent; resolved says “Review requested”, rejected offers it again." },
        { name: "defaultDetailsOpen", type: "boolean", default: "false", description: "Start with the triggers open." }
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
        "- The notice is a section labelled by its title. The action is spelled out (“Blocked by policy”), so the tone colour is never the only signal.",
        "- “What triggered this” is a disclosure button (aria-expanded, aria-controls). The review result is announced as a status.",
        "- Suggestions are full-width buttons with a 44px touch height on coarse pointers."
      ]
    }
  ],
  whenToUse: [
    "Telling someone in the thread that a request was refused, trimmed or rewritten by policy, and what to do instead.",
    "Showing a warning that rides along with an answer that was allowed."
  ],
  whenNotToUse: [
    "Editing the rules themselves: use [Agent Policy](/docs/agent-policy).",
    "Asking a person to approve an action before it runs: use [Approval prompt](/docs/approval-prompt)."
  ]
};

export default meta;
