import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "decode-text",
  title: "Decode Text",
  description: "Text that resolves out of noise into its final value, for keys, IDs, approvals and headlines. It can also scramble a link or button label again each time the pointer or focus arrives.",
  section: "Components",
  category: "Text Animation",
  usedFor: [],
  examples: [
    {
      title: "Decode Text",
      controls: [
        "Value",
        "sk-live-7f3a9c21 Deploy approved agent-04 online"
      ],
      registry: [
        "decode-text"
      ],
    },
    {
      title: "Scramble on hover",
      controls: [],
      registry: [
        "decode-text"
      ],
    }
  ],
  registry: [
    "decode-text"
  ],
  props: [
    {
      rows: [
        {
          name: "text",
          type: "string",
          description: "The final text. Changing it plays the decode again."
        },
        {
          name: "duration / delay",
          type: "number (ms)",
          default: "1100 / 0",
          description: "Time from noise to text; wait before starting."
        },
        {
          name: "charset",
          type: "\"alnum\" | \"hex\" | \"binary\" | \"symbols\" | string",
          default: "\"alnum\"",
          description: "Glyphs for the noise."
        },
        {
          name: "mono",
          type: "boolean",
          default: "false",
          description: "Mono font for keys, hashes and IDs."
        },
        {
          name: "loop",
          type: "number (ms)",
          description: "Replay this long after it settles."
        },
        {
          name: "startComplete",
          type: "boolean",
          default: "false",
          description: "Start with the final text, then decode again on loop. For posters and previews."
        },
        {
          name: "replayOnHover",
          type: "boolean",
          default: "false",
          description: "Decode again when the pointer enters, focus lands on the text or the link or button around it, or a finger presses it. A run already playing is not restarted. Pair with startComplete for labels."
        },
        {
          name: "onDone",
          type: "() => void",
          description: "Called when the text has settled."
        },
        {
          name: "Layout",
          type: "-",
          description: "The final text holds the size, so the line never jumps while the noise runs."
        },
        {
          name: "Accessibility",
          type: "-",
          description: "Screen readers get the full text once; the animated layer is aria-hidden. prefers-reduced-motion shows the final text, and hover replays do nothing. Pauses offscreen, in hidden tabs and on paused."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Values that resolve once, such as a generated key, a code or a result revealed after work."
  ],
  whenNotToUse: [
    "Numbers that keep changing: use [Number Ticker](/docs/number-ticker).",
    "Long sentences: the noise makes them hard to read."
  ]
};

export default meta;
