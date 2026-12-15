import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "prize-wheel",
  title: "Prize Wheel",
  description: "A spinning prize wheel for loyalty perks, raffles and giveaways. Throw the face with a finger or the mouse, or press the hub: the wheel keeps the speed of the throw and slows on friction while a springy pointer on the right edge clicks over every peg. The result is weighted by the host and drawn from a seed (or by your server), the prize opens in a card with its code, and the chance of every prize stays listed beside the wheel.",
  section: "Components",
  category: "Effects",
  usedFor: ["Loyalty cards that turn a milestone into a small surprise", "Raffles where the organiser draws the prize and the spin reveals it", "Picking a team, a month or a topic in a playful way", "Launch or event pages that hand out codes"],
  examples: [
    { title: "Prize Wheel", controls: ["Spins", "As many as you like One spin", "Chances", "List the chances"], registry: ["prize-wheel", "segmented-control", "switch"] },
    { title: "Drawn by the organiser", controls: ["Drawn prize", "Desk lamp Desk plant Pen set"], registry: ["prize-wheel", "segmented-control"] },
    { title: "Edge cases", controls: ["Case", "Two slices Twelve slices No heading or chances"], registry: ["prize-wheel", "segmented-control"] },
  ],
  registry: ["prize-wheel"],
  props: [
    {
      rows: [
        { name: "segments", type: "{ id?, name, note?, code?, odds?, highlight? }[]", description: "The prizes, clockwise from 12 o'clock, two to twelve. name is printed on the face (about 12 characters), note and code go in the result card, odds is the relative chance (1 when left out) and highlight tints the slice." },
        { name: "title / description", type: "string", description: "Heading and one line beside the wheel until a prize lands. Without a title the section is named by label." },
        { name: "seed", type: "number", default: "1", description: "Seeds the built-in weighted draw. The draw happens when a spin starts, never during render, and the same seed gives the same run of prizes." },
        { name: "drawIndex", type: "(spin, segments) => number", description: "Returns the index of the prize when a spin starts, for a result decided on your server. spin counts from 0. Replaces the built-in draw." },
        { name: "onLand", type: "(index, segment) => void", description: "Called once per spin, when the wheel comes to rest." },
        { name: "singleSpin", type: "boolean", default: "false", description: "Allows one spin. Afterwards the hub reads Claimed and Spin again is not offered." },
        { name: "hideChances", type: "boolean", default: "false", description: "Hides the list of prizes with their chance. The wheel's accessible name still lists them." },
        { name: "labels", type: "{ spin?, spinning?, claimed?, again?, won?, chances?, hint?, weak?, copy?, copied? }", description: "Every visible word, for localisation." },
        { name: "label", type: "string", default: '"Prize wheel"', description: "Accessible name of the wheel image and, without a title, of the section." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "A throw keeps its speed: the release speed of the last 100ms picks the duration, and the travel is the landing spot of the drawn prize nearest to how far that speed would carry",
    "The angle follows 1 - (1 - t)^3, so speed fades without a seam and the last pegs crawl past the pointer",
    "Pressing the hub winds the wheel back 9° over 200ms before it lets go, so a pressed spin does not start at full speed out of nowhere",
    "The pointer moves only when a peg pushes its tip: it bends up to 28°, the peg slips under, and a hard spring with little damping flicks it home with a few overshoots",
    "Collisions run in substeps of at most 1.5° of wheel travel, so no peg slips through at full speed",
    "A slow drag that lets go without a throw leaves the wheel where it is and says to throw harder",
    "The landing spot sits well inside the slice, never on a peg, so the result is never ambiguous; a two-slice wheel starts with the pointer on a peg, not on a label",
    "One rAF loop writes the face rotation and the pointer bend to the DOM and stops when both rest; scrolled out of view a running spin jumps to its end",
  ],
  states: [
    { state: "Ready", moves: "Wheel at rest, heading, hint and chances beside it", timing: "-" },
    { state: "Dragging", moves: "Face follows the finger around the hub; pegs push the pointer", timing: "direct" },
    { state: "Spinning", moves: "Wind-up (pressed spins), then friction decay; the pointer rattles, then ticks peg by peg; hub reads Spinning", timing: "2.6–7.2s" },
    { state: "Won", moves: "Slice fills with the primary colour, the result card rises in, the chances row is marked", timing: "300ms fill, 420ms card" },
    { state: "Claimed", moves: "With singleSpin: hub reads Claimed and no longer spins", timing: "-" },
    { state: "Reduced motion", moves: "No wind-up, decay or pointer wobble: the wheel turns to the prize at once and the card appears in place", timing: "0ms" },
  ],
  worksWith: [
    { slug: "copy-button", title: "Copy button", note: "The result card copies the code with the kit Copy button." },
    { slug: "confetti", title: "Confetti", note: "Fire it from onLand for a highlighted prize." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The hub is a real button: Enter or Space spins. While the wheel turns it is aria-disabled rather than disabled, so focus stays on it, and Spin again hands focus back to the hub before the card goes away.",
        "The wheel is one image whose name lists every prize with its chance. A polite status says Spinning once, then the prize with its code spelled out letter by letter. The winner is named in the card and marked in the list with words, not by colour alone.",
      ],
    },
    {
      title: "Fair draws",
      paragraphs: [
        "The built-in draw follows the odds from a seeded generator, which suits demos, tests and prizes of no value. For anything real, decide the prize on your server, return it from drawIndex and add singleSpin, so the browser never chooses its own reward.",
      ],
    },
  ],
  whenToUse: ["A moment of chance that is the point of the screen: a loyalty milestone, a raffle reveal or a playful picker."],
  whenNotToUse: [
    "Everyone gets the same reward: show it with a [Copy button](/docs/copy-button).",
    "Billing, checkout or anything where chance would feel unfair.",
  ],
};

export default meta;
