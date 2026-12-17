import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "redacted-text",
  title: "Redacted Text",
  description: "AI output with personal data masked: each name, email, card, address or phone number sits under a soft bar labelled with its type, sized to the real value, revealed for a few seconds on a click, with a type legend, Reveal all and copies that keep what is hidden hidden.",
  section: "Blocks",
  category: "Trust & safety",
  usedFor: ["Support summaries", "Transcripts", "Compliance logs", "PII masking", "Privacy-safe output"],
  examples: [
    { title: "Redacted Text", controls: ["Tone", "Neutral Tinted", "Reveal time", "3s 5s 10s", "State", "Ready Scanning Error Empty"], registry: ["redacted-text"] },
    { title: "From character offsets and audit stream", controls: [], registry: ["redacted-text"] },
  ],
  registry: ["redacted-text"],
  props: [
    {
      rows: [
        { name: "segments", type: "RedactedSegment[]", description: "Mix of plain strings and { id?, kind, value, label? } items. Each masked bar occupies the exact inline-grid box of its real value so revealing never reflows the paragraph." },
        { name: "text / redactions", type: "string / RedactionRange[]", description: "Alternative to segments: pass plain text with character offset ranges ({ id?, start, end, kind, label? }). Out-of-bounds indices are clamped and overlapping ranges are skipped." },
        { name: "title / subtitle / icon", type: "ReactNode", description: "Optional header block on the left of the card (for example a summary title, agent role, and mark)." },
        { name: "revealMs / pauseOnHover", type: "number / boolean", default: "5000 / true", description: "How long a clicked item stays visible before blurring back out (clamped 1500 to 30000 ms). Holding pointer or keyboard focus on a revealed span pauses the wick until you leave." },
        { name: "tone", type: "\"neutral\" | \"tinted\"", default: "\"neutral\"", description: "Calm monochrome frosted bars, or subtle semantic tints shared between the inline bars and the legend swatches." },
        { name: "revealedIds / defaultRevealedIds / onRevealedChange", type: "string[] / (ids) => void", description: "Controlled or uncontrolled reveal state. Pressing Reveal all holds every span open until Hide all is pressed." },
        { name: "onReveal", type: "(event: RedactionEvent) => void", description: "Fires on every reveal, mask, type toggle, or safe copy with action, item, kind, hiddenCount, totalCount and timestamp." },
        { name: "allowRevealAll / allowCopy / showLegend / showAudit", type: "boolean", default: "true / false / true / true", description: "Toggle the header Reveal all button, the safe Copy text button, the footer type-count legend, and the reserved-height audit status line below the card." },
        { name: "loading / onCancel", type: "boolean / () => void", default: "false / -", description: "Scanning state while an agent or classifier masks output: locks spans, traces the card with a 1.5px hairline border, and shows Stop scan when onCancel is provided." },
        { name: "error / onRetry", type: "string | null / () => void", default: "null / -", description: "Fail-closed error banner when verification fails. Personal data stays locked until cleared or retried." },
        { name: "auditLabel / emptyMessage / ariaLabel", type: "string | fn", description: "Custom audit formatter, empty-state message, and accessible region label." },
      ],
    },
  ],
  handles: [
    "Masks each name, email, card, address, phone number or custom type behind a soft inline bar sized to the real value so revealing never reflows surrounding lines.",
    "Reveals a clicked or keyboard-activated item for revealMs with a shrinking hairline time-left wick, then blurs it calmly back under the frosted cover.",
    "Counts how many items remain hidden in a fixed-width header chip and pairs it with a Reveal all and Hide all toggle.",
    "Summarises each sensitive data type at the foot of the card with counts, where pressing any type reveals or masks every span of that category.",
    "Protects clipboard copies by replacing still-hidden spans with bracketed type placeholders such as [Name] while preserving revealed spans.",
    "Fails closed while scanning or when an error is present, keeping every personal value locked until verification succeeds.",
  ],
  states: [
    { state: "First render", moves: "All masked bars paint at rest in their final inline boxes; nothing moves", timing: "none" },
    { state: "Reveal an item", moves: "The frosted cover fades out while the real text unblurs in place", timing: "180ms, ease out" },
    { state: "Re-mask after timer", moves: "The text blurs out and the frosted cover returns", timing: "120ms, ease out" },
    { state: "Bar or chip hover", moves: "Border and ink contrast step up on fine pointers", timing: "120ms, ease out" },
    { state: "Scanning state", moves: "A 1.5px hairline light fades onto the card border", timing: "280ms, ease out" },
    { state: "Reduced motion", moves: "Values reveal and mask at once with no blur or moving wick", timing: "0ms" },
  ],
  worksWith: [
    { slug: "grounded-answer", title: "Grounded Answer", note: "Pairs with it when a masked summary also links sentences to source passages." },
    { slug: "ai-answer", title: "AI Answer", note: "Sits inside an assistant reply turn that needs privacy-safe output." },
    { slug: "secret-field", title: "Secret Field", note: "Use Secret Field instead for standalone API keys or passwords in settings forms." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every masked value is a native button with aria-expanded and a descriptive label naming the hidden type; Enter or Space reveals or masks it at once without waiting for transitions.",
        "Hidden values stay aria-hidden and non-selectable until revealed, and selecting prose to copy replaces still-hidden spans with bracketed type placeholders such as [Name] or [Address].",
        "Legend entries act as per-type toggle buttons with aria-pressed, and the reserved-height audit line announces disclosures politely via role=\"status\".",
        "Under prefers-reduced-motion: reduce, values reveal and mask immediately with no blur transition and no moving countdown wick.",
      ],
    },
  ],
  whenToUse: ["AI summaries, support tickets, transcripts or compliance logs where personal data (names, emails, cards, addresses, phone numbers) must stay masked by default.", "Timed peek-to-reveal workflows that log every disclosure without reflowing the surrounding paragraph."],
  whenNotToUse: ["A password or API key input field with copy and show toggle: use [Secret Field](/docs/secret-field).", "An AI answer linked to document citations: use [Grounded Answer](/docs/grounded-answer).", "A spoiler the reader reveals for fun, words or a picture under drifting dust: use [Spoiler Dust](/docs/spoiler-dust)."],
};

export default meta;
