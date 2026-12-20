import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tone-tuner",
  title: "Tone Tuner",
  description:
    "Steer a written reply with a few dials instead of a prompt. Voice chips and two three-step sliders, formality and detail, ask your model for a rewrite once the last change settles. Only the sentences that changed fade out and back in, so the rest of the message stays still; words the first draft did not have can be marked, the header counts them, and Copy takes what is on screen. The dials sit above the message, so a longer rewrite never moves them. Your callback does the rewriting.",
  section: "Blocks",
  category: "CRM",
  usedFor: ["Tone controls on an AI-drafted support or sales reply", "Comparing a brand voice against the original copy", "Shortening or expanding a message without writing a prompt"],
  examples: [{ title: "Tone Tuner", controls: ["Times out"], registry: ["tone-tuner", "switch"] }],
  registry: ["tone-tuner"],
  props: [
    {
      rows: [
        { name: "draft", type: "string", description: "The original draft and the base of every rewrite and of the change marks. A blank line starts a paragraph; a lone line break stays as a break (as in a sign-off)." },
        {
          name: "redraft",
          type: "(request: ToneRequest, signal: AbortSignal) => Promise<string>",
          description:
            "Your model call. The request carries the draft, the three settings, and instructions: a prompt line built from them that asks to keep every fact, number and name. Resolve with plain text using the same paragraph breaks; a rejection shows Rewrite failed with Try again. A newer change aborts the call in flight.",
        },
        { name: "value / defaultValue / onValueChange", type: "ToneValue", default: "{ formality: 1, detail: 1, voice: null }", description: "Each slider is a ToneLevel (0, 1 or 2, low to high); voice is a chip id or null. The draft shows as is at the starting settings; coming back to them restores it without a call." },
        { name: "voices", type: "ToneVoice[]", default: "Facts first, Apology first, Cheerful, By the book", description: "{ id, label, describe, icon?, start? }. describe goes into the instructions; start moves the sliders when the chip is picked. Picking a pressed chip again clears the voice." },
        { name: "recipient", type: "{ name, subject?, image? }", description: "Who the reply is for, in the header." },
        { name: "markNew / defaultMarkNew / onMarkNewChange", type: "boolean", default: "– / true", description: "Mark the words the first draft did not have." },
        { name: "settleMs", type: "number", default: "250", description: "How long the dials must rest, in ms, before a request goes out." },
        { name: "onRedraft / onCopy", type: "(text, value) => void / (text) => void", description: "When a rewrite lands, and after Copy." },
      ],
    },
    {
      title: "Helpers",
      rows: [
        { name: "toneInstructions(settings, voices?)", type: "string", description: "The instruction sent with each request, for logging or for a server-side call." },
        { name: "changedWords(base, next)", type: "boolean[]", description: "Which words of next are not in the longest common word run with base (case and punctuation ignored)." },
      ],
    },
  ],
  handles: [
    "Waits for the dials to settle, then sends one rewrite request with the instructions built from the settings, and drops the answer of any older request",
    "Fades only the changed sentences out, swaps them unseen and fades them in, so unchanged sentences never move",
    "Marks the words the first draft did not have and counts them next to the total; the Mark new words switch turns them off",
    "Shows the state in words with a glyph: Your draft, Redrafting, Redrafted with the settings, or Rewrite failed with Try again",
    "Copies the version on screen",
  ],
  states: [
    { state: "Redrafting", moves: "The status shimmers", timing: "until the callback settles" },
    { state: "New version", moves: "Changed sentences fade out together, swap, and fade back in", timing: "100ms out, 160ms in" },
    { state: "Reduced motion", moves: "Sentences swap in place; marks, counts and states stay", timing: "instant" },
  ],
  worksWith: [
    { slug: "ai-email-draft", title: "AI Email Draft", note: "Drafts the first reply from the record; the tuner adjusts it." },
    { slug: "diff", title: "Diff", note: "For exact line-by-line comparisons of longer text." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The chips form a group called Voice, each one a toggle (aria-pressed). Both sliders carry a visible name and speak its level as a word (\"Polished\", \"Thorough\"), with arrows, Home and End stepping through the three levels.",
        "Changed words sit in mark elements and the header gives their number, so colour is never the only cue. A polite status announces each rewrite with its settings and any failure; Try again sits next to the failure and hands focus to the message.",
      ],
    },
  ],
  whenToUse: ["An AI reply that people tune before sending.", "Checking short marketing copy against a brand voice, one dial at a time."],
  whenNotToUse: ["Free-form edits with a prompt: use a chat or [AI Inline Edit](/docs/ai-inline-edit).", "Long documents or exact diffs: use [Diff](/docs/diff)."],
};

export default meta;
