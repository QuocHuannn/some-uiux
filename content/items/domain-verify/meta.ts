import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "domain-verify",
  title: "Domain Verify",
  description: "The custom domain step of a settings page in one card. Someone types a domain (a pasted URL is cleaned to its host), gets the DNS records to create with a copy button on every value, and a checker asks a set of resolvers again and again. Each record settles on valid, not found or wrong value, a wrong value shows what the resolvers returned and how to fix it, and a meter shows how many resolvers already agree. The card ends on verified, and can check again, retry a failed lookup or remove the domain.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Serving a help center, docs, status page or shop from the customer's own domain", "Verifying a sending domain for email before delivery is switched on", "Any setup step where values are copied into another dashboard and you wait for them to spread"],
  examples: [
    { title: "Domain Verify", controls: ["Failure", "Fail the next lookup"], registry: ["domain-verify", "switch"] },
    { title: "Saved domain, checking on open", controls: [], registry: ["domain-verify", "button"] },
    { title: "Edge cases", controls: ["Case", "Bare Many Stuck"], registry: ["domain-verify", "segmented-control"] },
  ],
  registry: ["domain-verify"],
  props: [
    {
      rows: [
        { name: "title / description", type: "string", default: '"Connect a domain" / one line', description: "The card heading and the muted line under it." },
        { name: "defaultDomain", type: "string", default: '""', description: "Prefills the field. On Add, the protocol, credentials, path, port and trailing dot are removed and the rest is lowercased before it is validated." },
        { name: "defaultAdded", type: "boolean", default: "false", description: "Starts with defaultDomain already added and a check running, for a domain that was saved earlier." },
        { name: "recordsFor", type: "(domain) => DnsRecord[]", default: "CNAME (A on a bare domain) + ownership TXT", description: "The records to create. A DnsRecord is { id, type, host, value, purpose? }; type is A, AAAA, CNAME, TXT, MX or CAA." },
        { name: "lookup", type: "({ domain, records, signal, poll, round }) => Promise<CheckResult>", description: "One DNS lookup. Return { records: { id, status, found?, fix? }[], resolvers: { agree, total } }, status being valid, missing or wrong. poll counts lookups within a round (from 1); a round starts on Add, Check again or Retry. A rejection shows its message with Retry. Without it, a simulation plays: a stale value in the first round, then success." },
        { name: "pollInterval", type: "number", default: "1200", description: "Ms between lookups while records are still missing." },
        { name: "maxChecks", type: "number", default: "8", description: "Lookups per round before it stops on Not found yet and offers Check again." },
        { name: "onPhaseChange", type: '(phase: "enter" | "checking" | "fix" | "error" | "verified") => void', description: "Every phase change, from the click or lookup that caused it." },
        { name: "onVerified / onRemove", type: "(domain) => void", description: "When every record is valid, and when the domain is removed." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Pasting https://Docs.Example.com/path cleans to docs.example.com; anything that is still not a domain is flagged on the field with an example",
    "A record keeps one row size through every state: the status swaps with a 160ms fade and 2px rise, never resizing the row",
    "Polling stops on the first wrong value (no point asking again until it is fixed), on success, or after maxChecks",
    "A hidden tab holds the next lookup until the tab is visible again",
    "Remove, Check again and unmount abort the lookup in flight and its timer; a late answer is ignored",
    "Long hosts and values truncate with the full text in a title, and Copy always copies the full value",
    "Under about 512px of card width each record stacks: type, host and status on one line, the value and Copy below",
  ],
  states: [
    { state: "Enter", moves: "Field with hint or error", timing: "instant" },
    { state: "Records arrive", moves: "Rows fade in, 40ms apart", timing: "160ms" },
    { state: "Checking", moves: "Spinners on unresolved rows, resolver meter fills", timing: "200ms per segment" },
    { state: "Wrong value", moves: "Row turns destructive and shows the fix; polling stops", timing: "160ms swap" },
    { state: "Verified", moves: "Every row valid, the meter turns to the success colour, the action goes away", timing: "200ms" },
    { state: "Error", moves: "Message in the footer, Retry", timing: "instant" },
    { state: "Reduced motion", moves: "Same states and labels; no fades, the spinner holds still", timing: "0ms" },
  ],
  worksWith: [
    { slug: "copy-button", title: "Copy Button", note: "Used for every record value." },
    { slug: "settings-layout", title: "Settings Layout", note: "Put the card on the domains page of a settings screen." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a section named by its title, and the records are a list named DNS records. The field has a label, is marked invalid with its error as the description, and Enter adds the domain. After Add, focus moves to the domain name; after Remove, back to the field.",
        "Status is never colour alone: every row and the domain carry an icon and a word. A polite live region speaks each outcome once: checking, needs a fix, not found yet, verified, removed or the lookup error. Each Copy button is named for its record (Copy TXT value) and announces the copy.",
      ],
    },
    {
      title: "Wiring a real check",
      paragraphs: ["Ask several public resolvers per lookup and count how many return every expected answer for resolvers.agree. Return wrong only when a resolver answers with a different value, and put that value in found so the fix line can show it."],
    },
  ],
  whenToUse: ["One domain that has to be pointed at your product and confirmed."],
  whenNotToUse: ["Buying or searching for domains: use a search field with results.", "Managing a whole list of domains: show them in a table and open this card for the one being set up.", "A single value to copy: use [Copy Button](/docs/copy-button)."],
};

export default meta;
