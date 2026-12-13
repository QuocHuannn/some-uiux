import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "prompt-keyboard",
  title: "Prompt Keyboard",
  description: "A chat prompt that types itself above a tilted glass keyboard. Each key lights as it is pressed and sends a soft wave across the Gradient Floor under it, then the prompt is sent and the next one starts.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: [],
  examples: [
    {
      title: "Prompt Keyboard",
      controls: [
        "Prompts",
        "Agents Short",
        "Layout",
        "QWERTY QWERTZ AZERTY",
        "Speed",
        "0.5× 1× 2×",
        "Accent",
        "Gradient floor Paused",
        "Restart"
      ],
      registry: [
        "prompt-keyboard"
      ],
    }
  ],
  registry: [
    "prompt-keyboard"
  ],
  props: [
    {
      rows: [
        {
          name: "prompts",
          type: "string[]",
          default: "three agent prompts",
          description: "Typed one after the other, then round again. Keep each under about 76 characters: the card shows two lines."
        },
        {
          name: "layout",
          type: "\"qwerty\" | \"qwertz\" | \"azerty\" | string[]",
          default: "\"qwerty\"",
          description: "Letter rows, centred, with a space bar under them. Your own: [\"qwfpg\", \"arstd\", \"zxcvb\"]. A character that is not on the layout lights nothing and sends its wave from the middle."
        },
        {
          name: "speed",
          type: "number",
          default: "1",
          description: "Typing speed multiplier, about 12 characters a second at 1."
        },
        {
          name: "color",
          type: "string",
          default: "\"#6366f1\"",
          description: "Accent of the lit key, the send button and the floor: a theme token, a CSS variable or any CSS colour."
        },
        {
          name: "floor",
          type: "boolean",
          default: "true",
          description: "Draw a Gradient Floor under the keyboard and send it a wave at each key's position."
        },
        {
          name: "onKey",
          type: "(key: string, x: number) => void",
          description: "Every key press, with the key's centre as a fraction of the width: pulse your own Gradient Floor, play a sound, count keys."
        },
        {
          name: "once",
          type: "boolean",
          default: "false",
          description: "Type the first prompt once and stop, with no send."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Stops the typing where it is. It also stops offscreen and in hidden tabs, and carries on in place."
        },
        {
          name: "label",
          type: "string",
          description: "The accessible description. Default lists the prompts."
        },
        {
          name: "className",
          type: "string",
          description: "On the root, a 16:11 box that fills its container. Sizes use container units, so it scales."
        },
        {
          name: "Motion",
          type: "-",
          description: "One timer step per character, a CSS transition per key and one short wave on the floor: no frame loop, so it stays cheap. Reduced motion: the first prompt, fully typed, nothing lit, a still floor."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A hero or onboarding scene that shows what typing a prompt to your product feels like.",
    "A launch page where the keys, the prompt and the lit floor tell the story without a screenshot."
  ],
  whenNotToUse: [
    "A real chat input: it only plays a script, nothing is typed into it: use [Chat Composer](/docs/chat-composer).",
    "A quieter card illustration: use [Tab Overload](/docs/tab-overload)."
  ]
};

export default meta;
