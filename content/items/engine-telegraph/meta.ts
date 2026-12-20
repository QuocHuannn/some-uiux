import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "engine-telegraph",
  title: "Engine Telegraph",
  description:
    "An order dial for a few ordered states that someone else has to carry out. You set the order with the long handle; the short red pointer is the answer, moved when the other side confirms. While they disagree the order is pending, on the dial and in words. Choose with the plates and arrow keys, swing the handle, or tap an order on the face.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "Rollout stages for a deploy, where the cluster takes a moment to reach the stage you asked for",
    "Throttles and modes handed to a worker or a device: crawl speed, sync mode, an agent's level of independence",
    "Any setting where 'what I asked for' and 'what is actually running' can differ for a while",
  ],
  examples: [
    { title: "Engine Telegraph", controls: ["Cluster answers", "In 1 s In 4 s Never"], registry: ["engine-telegraph", "segmented-control"] },
    { title: "Without an answer", controls: [], registry: ["engine-telegraph"] },
  ],
  registry: ["engine-telegraph"],
  props: [
    {
      rows: [
        { name: "orders", type: "{ value: string; label: string; tone?: \"default\" | \"danger\"; disabled?: boolean }[]", description: "The orders from left to right, 2 to 7, spread over the top of the dial. Labels longer than six letters with a space print on two lines. tone=\"danger\" prints the order in red and tints its sector, for an order that stops or undoes something." },
        { name: "value / defaultValue", type: "string", default: "the first order", description: "The order you have set, controlled or uncontrolled." },
        { name: "onValueChange", type: "(value: string) => void", description: "Called when a plate, an arrow key, the handle or a tap on the face picks a new order. Send the order to the other side from here." },
        { name: "confirmed", type: "string", description: "The order the other side has acknowledged; it moves the red pointer. While it differs from the value the order is pending. Leave it out when nothing answers: the dial then shows only your handle's order." },
        { name: "peer", type: "string", default: "\"the other side\"", description: "Who answers, as written in the status line (\"Waiting for the cluster, still at Hold.\")." },
        { name: "status", type: "({ ordered, confirmed, pending }) => string", description: "Your own status line, from the two orders and whether one is pending." },
        { name: "label", type: "string", description: "Accessible name of the radiogroup." },
        { name: "disabled / className / style", type: "boolean / string / CSSProperties", description: "Locks the plates and the handle; the root's class and style." },
      ],
    },
  ],
  handles: [
    "Two pointers on one dial: your handle shows what you asked for, the red pointer what the other side has done, so a pending order reads at a glance",
    "The plates are a radiogroup with one Tab stop; arrows move and select, Home and End jump to the ends, disabled orders are skipped",
    "Swing the handle with a mouse or a finger: it follows the hand, sticks a little at each order like a detent, and settles on the nearest one when you let go",
    "On touch only the handle grabs the finger, so swiping over the rest of the dial still scrolls the page; a tap on an order printed on the face picks it",
    "The status line is the group's description and a polite live region: it says what was ordered and who you are waiting for, then the confirmation",
  ],
  states: [
    { state: "New order", moves: "Handle swings to the order, the dial jolts once, the lamp turns amber and pulses", timing: "410ms glide, 320ms jolt" },
    { state: "Confirmed", moves: "Red pointer swings after the handle with a small overshoot, the lamp turns green", timing: "670ms pop" },
    { state: "Dragging", moves: "Handle follows the hand with a pull toward the nearest order", timing: "live" },
    { state: "Pending for long", moves: "Nothing gives up on its own; the lamp keeps pulsing and the status keeps naming the last confirmed order", timing: "until confirmed" },
    { state: "Reduced motion", moves: "Pointers jump, no jolt, the lamp holds steady", timing: "instant" },
  ],
  worksWith: [
    { slug: "segmented-control", title: "Segmented Control", note: "The same choice, flat and compact, when nobody has to answer." },
    { slug: "arming-switch", title: "Arming Switch", note: "Guard the one order that must never fire by accident." },
    { slug: "knob", title: "Knob", note: "A continuous value instead of a few named stops." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The plates are real radio buttons in a labelled radiogroup; the dial is drawn for sighted users and hidden from assistive technology, because everything it shows is also in the plates and the status line. A small red dot on a plate marks the order the other side has confirmed.",
        "Colour is never the only signal: the lamp's state is spelt out in the status line, and risky orders are named as such by their label, not only by their red print.",
      ],
    },
    {
      title: "Wiring it up",
      paragraphs: [
        "Keep two pieces of state: the order you sent (value) and the last acknowledgement you received (confirmed). Update value at once in onValueChange, send it, and set confirmed when the other side reports back, from a poll, a socket message or a job status. If the other side refuses, set value back to what it confirmed.",
      ],
    },
  ],
  whenToUse: ["Two to seven ordered stops, where the system needs time to reach the stop you ask for and people should see that gap."],
  whenNotToUse: [
    "A choice that takes effect at once: use [Segmented Control](/docs/segmented-control).",
    "A continuous number: use [Knob](/docs/knob) or [Slider](/docs/slider).",
    "Unordered options: use [Radio Group](/docs/radio-group).",
  ],
};

export default meta;
