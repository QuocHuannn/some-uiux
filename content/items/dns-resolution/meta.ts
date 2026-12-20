import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dns-resolution",
  title: "DNS Resolution",
  description:
    "How a name becomes an address, drawn as a sequence diagram. Five participants stand in a row (browser, resolver, root, TLD and name server) with a dashed lifeline under each. The questions and referrals appear as arrows between the lifelines, one row at a time, each with the words it carries: the resolver asks the root, is pointed to the TLD servers, then to the zone's name server, which answers with the address and a TTL. The answer reaches the browser while the header counts the lookup time. A cache strip under the diagram stores the record with a draining TTL ring, and after a \"later\" divider the same question is answered straight from that cache. Six steps can be played, paused or jumped to.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: ["Custom domain setup guides", "DNS hosting and resolver pages", "Explaining TTLs and caching", "Networking lessons"],
  examples: [
    { title: "DNS Resolution", controls: ["Repeat", "Start over after the cached lookup"], registry: ["dns-resolution", "switch"] },
    { title: "Short TTL", controls: [], registry: ["dns-resolution"] },
    { title: "Edge cases", controls: ["Case", "Held Long names No controls, 2×"], registry: ["dns-resolution", "segmented-control"] },
  ],
  registry: ["dns-resolution"],
  props: [
    {
      rows: [
        { name: "domain", type: "string", default: '"docs.fernhill.garden"', description: "Domain to resolve. Its TLD (.garden), the zone (fernhill.garden) and the default name server host (ns1.fernhill.garden) come from it." },
        { name: "address", type: "string", default: '"198.51.100.42"', description: "What the name server answers. Use a documentation range (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24 or 2001:db8::/32) for made-up hosts." },
        { name: "ttl", type: "number", default: "900", description: "Seconds the answer may be cached. It labels the answer and drives the countdown in the cache strip." },
        { name: "lookupMs / cachedMs", type: "number", default: "63 / 2", description: "The full lookup time the header counts up to, and the time of the answer served from the cache." },
        { name: "nodes", type: 'Partial<Record<"browser" | "resolver" | "root" | "tld" | "authority", { label?, meta?, icon? }>>', default: "Browser, Resolver, Root, TLD, Name server", description: "Rename a participant, change the host or role shown under it (hidden on narrow cards) or its icon. The name server's meta is the host the TLD points to. Names feed the captions and the description." },
        { name: "title", type: "string", default: '"Looking up a name"', description: "Heading; also names the group." },
        { name: "speed", type: "number", default: "1", description: "Pace multiplier. One lookup and the cached repeat take about 14.5 seconds at 1; 0 holds the frame." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the story, easing to a stop; setting it back to false plays again. The reader can still press Play. On from the start, the card opens on the cached lookup." },
        { name: "autoPlay / loop", type: "boolean", default: "true / true", description: "Starts once half the card is on screen, unless the reader already used a control, and starts over after the cached lookup, fading the conversation out first. Without autoplay the card opens on the cached lookup." },
        { name: "controls", type: "boolean", default: "true", description: "Shows the step scrubber and the caption under it." },
        { name: "label", type: "string", description: "Your own text alternative for the drawing. Left out, one is composed from your props." },
        { name: "className / style", type: "string / CSSProperties", description: "On the outer card. --su-dns-accent colours the questions, the lit participants and the TTL ring (default --chart-1)." },
      ],
    },
  ],
  handles: [
    "Draws every frame from one position in time, so pausing, jumping to a step or starting over always shows the same picture; React re-renders only when the step changes",
    "Places the lifelines from the measured participant heads and keeps every message label inside the card, even when an arrow is shorter than its words",
    "Tells three kinds of message apart by more than colour: questions are solid, referrals dashed, and answers carry the address",
    "Reserves room for every row, the divider and the cache strip up front, so nothing below moves while the story plays",
    "Sleeps while scrolled away or in a background tab, eases to a stop on pause, and under reduced motion shows settled frames only, one step at a time when played",
  ],
  states: [
    { state: "Question", moves: "An arrow grows from one lifeline to the next with a dot at its tip; its label fades in halfway", timing: "700ms, ease in-out" },
    { state: "Earlier rows", moves: "Messages from finished steps dim so the current exchange stands out", timing: "var(--su-dur)" },
    { state: "Stored", moves: "The cache strip shows the record and its ring starts to drain", timing: "on the answer" },
    { state: "Later", moves: "A divider names the time skip, the ring drops by that share and the cached answer comes back in one short exchange", timing: "600ms drain, 300ms arrows" },
    { state: "Loop", moves: "The conversation fades out before the story starts over", timing: "500ms" },
    { state: "Reduced motion", moves: "Opens on the cached lookup; Play and the steps swap settled frames without travel", timing: "2.4s per step when playing" },
  ],
  worksWith: [
    { slug: "domain-verify", title: "Domain Verify", note: "The setup card where a user adds the records this lookup reads." },
    { slug: "payment-flow", title: "Payment Flow", note: "Another step-by-step explainer with the same scrubber." },
    { slug: "code-block", title: "Code Block", note: "Show the matching dig output beside the drawing." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The diagram is one image with a written description of the whole lookup: each server, the referrals, the address, the TTL, both times and the cached repeat. The labels inside it change as the story plays, so they are part of that image rather than read one by one.",
        "The steps under the drawing are buttons sharing one tab stop (the arrow keys, Home and End jump along them), each named \"Step 2 of 6\" with its title and marked aria-current while it plays. Jumping to a step reads out its caption; automatic playback says nothing.",
      ],
    },
    {
      title: "Telling the truth",
      paragraphs: [
        "The lookup is simplified: real resolvers often skip steps because they already cache the root and TLD answers, and they ask with minimised names. Say so near the card if your readers are network engineers.",
      ],
    },
  ],
  whenToUse: [
    "Domain, DNS or CDN docs that explain why the first visit takes longer than the next.",
    "Teaching how referrals and TTLs work, one exchange at a time.",
  ],
  whenNotToUse: [
    "Checking a user's real records: use [Domain Verify](/docs/domain-verify).",
    "A general pipeline between services: use [Tool Beam](/docs/tool-beam).",
  ],
};

export default meta;
