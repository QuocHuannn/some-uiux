import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "email-input",
  title: "Email Input",
  description:
    "An email field that reads the address back before you rely on it. A mistyped mailbox domain (gmial.con, outlok.com, yaho.com) gets a one-tap fix with the changed letters marked, a double @ or a stray dot gets its own repair, and while the part after @ is still being typed a short list offers the domains that match. It strips stray spaces, keeps the caret where it was, never rewrites the address by itself and never stops the form from being sent.",
  section: "Blocks",
  category: "Safeguards",
  usedFor: [
    "Sign-up, trial and checkout forms where a bounced confirmation mail loses the person",
    "Invites and shared-with fields, where a typo sends access to a stranger",
    "Billing and notification contacts that must reach someone",
  ],
  examples: [
    { title: "Email Input", controls: [], registry: ["email-input"] },
    { title: "Own domains and errors", controls: ["Server", "Accepts it Already invited"], registry: ["email-input"] },
  ],
  registry: ["email-input"],
  props: [
    {
      rows: [
        { name: "label / hint", type: "ReactNode", default: "\"Email\" / -", description: "The visible label, and help under the field while there is nothing to warn about." },
        { name: "value / defaultValue / onValueChange", type: "string / string / (value) => void", description: "Controlled or uncontrolled. onValueChange gets the cleaned value (spaces removed) on every change, fix and picked domain." },
        { name: "domains", type: "readonly string[]", default: "COMMON_EMAIL_DOMAINS", description: "Domains to compare against and to offer. Put your company's own domains first." },
        { name: "delay", type: "number", default: "700", description: "Pause in ms before a warning appears while typing. Leaving the field checks at once." },
        { name: "completeDomains", type: "boolean", default: "true", description: "Offer matching domains in a list while the part after @ is typed (a combobox with arrow keys, Enter or Tab, Escape)." },
        { name: "error", type: "ReactNode", description: "An error you own (already invited, blocked domain): a red ring and the message, above any typo notice." },
        { name: "size", type: "\"sm\" | \"md\" | \"lg\"", default: "\"md\"", description: "28, 32 or 36px high, taller on touch screens; matches Input." },
        { name: "messages", type: "Partial<EmailInputMessages>", description: "Every visible and spoken string, e.g. didYouMean, use, keepLabel, fixed." },
        { name: "…input props", type: "InputHTMLAttributes", description: "name, required, placeholder, disabled, autoFocus and the rest go to the input; className goes on the wrapper." },
        { name: "suggestEmailDomain / findEmailProblem / completeEmailDomain", type: "pure functions", description: "The checks on their own, safe on the server: the likely domain, a structural slip with its repair, and the domains that complete a partial one." },
      ],
    },
  ],
  handles: [
    "Waits for a pause in typing before it warns, and checks at once when the field loses focus.",
    "Shows a near-miss domain as one word with the letters the fix adds or moves marked (gmial.con → gma[i]l.co[m]), so the person sees exactly what Use would change.",
    "Use and Keep it as typed are buttons beside the notice; both hand focus back to the field with the caret at the end, and Keep stays dismissed for that address.",
    "Repairs a double @, a trailing dot, two dots in a row or a dot right after @ with one press.",
    "Offers matching domains while the domain is typed, in a list placed by the kit's floating helper so a clipped card cannot cut it off; pressing an option keeps focus in the field.",
    "Strips spaces as they are typed or pasted without moving the caret.",
    "Announces a warning once, as one sentence, in its own polite live region; the field points aria-describedby at the notice.",
    "Never blocks: the warning is advice, the form still submits, and an `error` you pass takes the red ring.",
  ],
  states: [
    { state: "Warning appears", moves: "The notice rises 6px and fades in; the field takes an amber ring", timing: "180ms after a 700ms pause" },
    { state: "Fixed", moves: "The address changes in place and a check draws beside “Changed … to …”", timing: "180ms; clears after 3s" },
    { state: "Domain list", moves: "Appears under the field, no animation", timing: "instant" },
    { state: "Reduced motion", moves: "Notices swap without the rise and the check without the draw", timing: "0ms" },
  ],
  worksWith: [
    { slug: "input", title: "Input", note: "Same field look and sizes; use Field for the other inputs of the form." },
    { slug: "verify-email", title: "Verify Email", note: "The next step: the code or link the corrected address receives." },
    { slug: "invite-members", title: "Invite Members", note: "For many addresses at once; this field is for one address that must be right." },
  ],
  notes: [
    {
      title: "Domains",
      paragraphs: [
        "The default list holds widely used mailbox domains as plain text. Pass `domains` with your own first (company domains, regional providers) so they win ties and are offered before public ones.",
      ],
    },
  ],
  whenToUse: [
    "Any field where a mistyped address means a mail that never arrives: sign-up, invites, billing contacts.",
  ],
  whenNotToUse: [
    "Many addresses pasted at once: use [Invite Members](/docs/invite-members) or [Tags Input](/docs/tags-input).",
    "Addresses you validate on the server only, with no person typing: call `suggestEmailDomain` and `findEmailProblem` directly.",
  ],
};

export default meta;
