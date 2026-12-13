import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "reaction-bar",
  title: "Reaction Bar",
  description:
    "Emoji reactions under a chat message: chips with counts that you toggle, who reacted on hover or focus, a quick row of six reactions, and the full emoji picker behind More. Your reaction pops in; one toolbar for the keyboard.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["React to a message in a team chat", "Acknowledge an agent's update without a reply", "Show how a team received an announcement", "Light feedback on comments"],
  examples: [{ title: "Reaction Bar", controls: ["Size"], registry: ["reaction-bar"] }],
  registry: ["reaction-bar"],
  props: [
    {
      rows: [
        { name: "reactions / defaultReactions / onReactionsChange", type: "Reaction[]", description: "{ emoji, count, reacted?, people? } in the order they were first added. Skin tones of one emoji share a chip." },
        { name: "onToggle", type: "(emoji, reacted) => void", description: "Every toggle, with whether you now react with it. Send it to your server here." },
        { name: "quick", type: "string[]", default: "👍 ❤️ 😂 🎉 😮 🙏", description: "The quick row in the add popover." },
        { name: "picker", type: "boolean", default: "true", description: "Offer the full Emoji Picker behind More." },
        { name: "skinTone / onSkinToneChange", type: "0 – 5", description: "Tone for the picker." },
        { name: "readOnly", type: "boolean", default: "false", description: "Counts and who reacted, nothing to toggle, no add button (an archived thread)." },
        { name: "size", type: "sm | md", default: "md", description: "24 or 28px chips (taller on touch)." },
        { name: "toggleReaction / reactorsText", type: "helpers", description: "The pure update the bar uses, for your own state or server; and the “Maya, Theo and you” sentence." },
      ],
    },
  ],
  handles: [
    "Toggles your reaction on a chip: the count goes up or down, the chip takes the accent tint, and it disappears when the last person takes theirs back.",
    "Adds a reaction from a quick row of six, or from the full emoji picker behind More, and merges it into an existing chip of the same emoji.",
    "Names who reacted in a hint on hover or focus: “Maya, Theo and 2 others reacted with :tada:”.",
    "Pops the emoji when you add yours and lets new chips spring in; chips that were there on load stay still.",
    "Announces each change in a polite live region (“Reacted with party popper”).",
  ],
  states: [
    { state: "First render", moves: "Nothing. Chips paint as they are", timing: "none" },
    { state: "New chip", moves: "It grows in from 55% with a small overshoot", timing: "320ms, spring" },
    { state: "You react", moves: "The emoji pops and tilts, then settles", timing: "420ms, ease out" },
    { state: "Press", moves: "The chip dips to 95%", timing: "150ms" },
    { state: "Reduced motion", moves: "No pop, no entrance, no dip; colours still change", timing: "0ms" },
  ],
  worksWith: [
    { slug: "emoji-picker", title: "Emoji Picker", note: "Installed with it. Opens behind More in the add popover." },
    { slug: "message-actions", title: "Message Actions", note: "Pairs with it under assistant messages: actions for the reply, reactions for the people." },
    { slug: "comment", title: "Comment", note: "Use it in a comment's footer for more than one reaction." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- One toolbar with one tab stop: Left and Right move between chips and the add button, Home and End jump to the ends.",
        "- Chips are toggle buttons (aria-pressed) named with the emoji, the count and “including you”; the hint names the people.",
        "- The add popover moves focus to the quick row (arrow keys move along it), closes on Escape and returns focus to the add button.",
        "- In read-only mode chips are not pressable but still focusable, so the hint is reachable.",
      ],
    },
  ],
  whenToUse: ["Team and human-plus-agent chat where a reaction often replaces a reply.", "Announcements and updates where you want to see who saw them."],
  whenNotToUse: [
    "Rating an AI answer: use the thumbs in [Message Actions](/docs/message-actions), which collect a reason.",
    "Picking an emoji to insert into text: use [Emoji Picker](/docs/emoji-picker).",
  ],
};

export default meta;
