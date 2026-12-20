import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dip-switch",
  title: "DIP Switch",
  description:
    "A bank of tiny slide switches in a moulded housing, for settings that are really a number: each switch is one bit, and the readout shows the bank in binary, octal, decimal or hex. Tap a switch to flip it, run a finger sideways to set a row in one go, or use the arrow keys, with Up for on and Down for off.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "File modes, where nine switches read as 755 or 644 while you set them",
    "Hardware addresses and jumper settings in device setup screens and firmware tools",
    "Bitmask fields in admin consoles (capability masks, log channels) where the number matters as much as the meaning",
  ],
  examples: [
    { title: "File mode", controls: ["Preset", "644 755 600", "Housing", "Red Blue Black"], registry: ["dip-switch", "segmented-control"] },
    { title: "Sensor address with a locked bit", controls: [], registry: ["dip-switch"] },
  ],
  registry: ["dip-switch"],
  props: [
    {
      rows: [
        { name: "switches", type: "{ value: string; label: string; disabled?: boolean }[]", description: "The switches from left to right, up to 16. A switch's accessible name is its number followed by its label. A disabled one stays focusable, reports itself as unavailable and ignores input." },
        { name: "value / defaultValue", type: "string[]", default: "[]", description: "The values of the switches that are on, controlled or uncontrolled." },
        { name: "onValueChange", type: "(value: string[]) => void", description: "Receives the values that are on, always in bank order, whatever order they were flipped in." },
        { name: "label", type: "string", description: "Accessible name of the whole bank." },
        { name: "bitOrder", type: "\"lsb-first\" | \"msb-first\"", default: "\"lsb-first\"", description: "lsb-first makes switch 1 bit 0, as printed on most hardware. msb-first makes the bank read like the written number, which suits file modes." },
        { name: "groupSize", type: "number", default: "0", description: "Leaves a gap after every n switches: 3 lines up with octal digits, 4 with hex digits." },
        { name: "readout", type: "\"none\" | \"binary\" | \"octal\" | \"decimal\" | \"hex\"", default: "\"none\"", description: "Prints the bank's number beside it, zero-padded to the bank's width (0b0101, 755, 0x0D)." },
        { name: "readoutLabel / formatReadout", type: "string / (n: number) => string", default: "\"Value\"", description: "The word above the readout, and your own text for it when the built-in formats do not fit." },
        { name: "legend", type: "boolean", default: "true", description: "Lists each switch's number, label and ON or OFF beside the bank. Turn it off when the readout says enough." },
        { name: "tone", type: "\"red\" | \"blue\" | \"black\"", default: "\"red\"", description: "Colour of the plastic housing. The housing keeps its colour in dark mode, like the real part." },
        { name: "onLabel", type: "string", default: "\"ON\"", description: "Printed above the switches and in the legend." },
        { name: "announce", type: "boolean", default: "true with a readout", description: "Reads the readout aloud, politely, once the bank has been still for 700 ms." },
        { name: "name", type: "string", description: "Submits the bank's number with a form through a hidden input. A disabled bank submits nothing, like a disabled native control." },
        { name: "disabled / className / style", type: "boolean / string / CSSProperties", description: "Locks every switch; the root's class and style." },
      ],
    },
  ],
  handles: [
    "One Tab stop for the whole bank: Arrow Left and Right move along it, Home and End jump to the ends, Arrow Up turns the focused switch on and Arrow Down turns it off, as printed",
    "A sideways run across the bank sets every switch it crosses to the new state of the first one; vertical swipes still scroll the page on a phone",
    "Each switch is a button with role=\"switch\" and aria-checked, named by its number and label; the visual legend repeats that and is hidden from screen readers",
    "The readout counts in any base and zero-pads to the bank's width, so a cleared bank still reads 000 or 0x00",
    "Locked switches never become disabled while focused: they keep their place in the arrow order and report aria-disabled",
  ],
  states: [
    { state: "Flip", moves: "The white actuator slides to the other end of its slot", timing: "120ms ease-out" },
    { state: "Sideways run", moves: "Each crossed switch slides as the pointer reaches it", timing: "120ms each" },
    { state: "Readout", moves: "The number and the legend change at once; the readout is announced after a pause", timing: "700ms quiet" },
    { state: "Locked", moves: "Actuator dimmed, cursor not-allowed, nothing moves", timing: "none" },
    { state: "Reduced motion", moves: "Actuators jump between ends", timing: "instant" },
  ],
  worksWith: [
    { slug: "switch", title: "Switch", note: "A single setting that does not need to read as a number." },
    { slug: "checkbox", title: "Checkbox", note: "Long, wordy option lists where each line matters more than the total." },
    { slug: "arming-switch", title: "Arming Switch", note: "A guarded action in the same hardware family." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The bank is a labelled group of switches with one roving Tab stop. Screen readers hear each switch's number, label and state; the readout is read once the bank settles, in a polite live region you can switch off with announce={false} when several banks share a page.",
        "Colour never carries the state: the actuator's position, the legend's ON and OFF and the readout all say it. The focus outline is drawn in the housing's print colour so it shows on red, blue and black plastic alike.",
      ],
    },
    {
      title: "Bit order",
      paragraphs: [
        "Hardware numbers its switches from bit 0 (lsb-first), so a datasheet that says 'switch 1 is A0' maps across directly. File modes and other numbers people read left to right want msb-first, so the leftmost switch is the biggest bit. dipNumber(switches, on, bitOrder) gives you the same number the readout shows.",
      ],
    },
  ],
  whenToUse: ["A setting that is a small number made of independent bits, where seeing every bit at once helps people get it right."],
  whenNotToUse: [
    "A handful of unrelated preferences: use [Switch](/docs/switch) rows with full sentences.",
    "An ordinary number someone types: use [Number Field](/docs/number-field).",
    "More than 16 bits: split them into named groups of checkboxes.",
  ],
};

export default meta;
