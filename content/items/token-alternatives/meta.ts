import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "token-alternatives",
  title: "Token Alternatives",
  description: "An answer with the words the model nearly wrote differently underlined. Open one to see the other words it weighed and how likely each was; pick another and the rest of the answer is written again from there. A confidence view warms the words it was least sure of.",
  section: "Blocks",
  category: "Chat",
  usedFor: [],
  examples: [
    {
      title: "Token Alternatives",
      controls: [],
      registry: ["token-alternatives"],
    }
  ],
  registry: ["token-alternatives"],
  props: [
    {
      rows: [
        { name: "slots", type: "TokenSlot[]", description: "{ id, options: { text, p }[] }, the model's own word first. These are the starting slots; compose may return new ones." },
        { name: "compose", type: "(choice, signal) => ComposedAnswer | Promise", description: "Builds the answer from the word picked in each slot: pieces are plain strings, { text, p } or { slot }. A promise keeps the words up to the pick and writes the rest when it lands; signal aborts when another pick replaces it; a throw shows the error." },
        { name: "prompt", type: "ReactNode", description: "The question, as the user's bubble above the answer." },
        { name: "defaultHeat", type: "boolean", default: "false", description: "Start with the confidence view on." },
        { name: "onChoiceChange", type: "(choice) => void", description: "Every pick and reset, with the whole choice." },
        { name: "Footer", type: "-", description: "The confidence switch, then one chip per changed word (old → new, with a button to go back) and Reset once two or more changed." },
        { name: "fromLogprobs", type: "(content, { minAlternative?, maxOptions? })", description: "Turns an OpenAI-style logprobs list into { pieces, slots }: a token becomes a slot when another word was at least minAlternative (0.08) likely." }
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
        "- Each swappable word is a button (aria-haspopup=listbox, aria-expanded) named with its probability: “Thursday, 41% likely. Show other words”.",
        "- The list opens on the current word; Up, Down, Home and End move, Enter picks, Escape or Tab closes it and returns focus to the word, and so does a pick.",
        "- Confidence is a switch; warmth is extra, the percentages carry the meaning. “Answer updated” is announced once a rewrite finishes.",
        "- Reduced motion shows the rewritten answer at once, with no word-by-word reveal."
      ]
    }
  ],
  whenToUse: [
    "Drafting tools where people steer a reply word by word instead of regenerating it.",
    "Teaching or debugging how sure a model was about each part of an answer."
  ],
  whenNotToUse: [
    "How well each claim is backed by sources: use [Confidence Marker](/docs/confidence-marker).",
    "Regenerating a whole message with another model: use [Message actions](/docs/message-actions)."
  ]
};

export default meta;
