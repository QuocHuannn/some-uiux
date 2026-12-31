import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "veil-reveal",
  title: "Veil Reveal",
  description: "A loose satin cloth lies over a card, creased, hemmed and a little too big for it. It comes up under the pointer; take a corner and it folds over itself, pull it off or tap it and it flies away, let go too early and it drifts back. A button does the same without dragging, and lays it over the card again.",
  section: "Components",
  category: "Effects",
  usedFor: ["A picture, a prize or a guest shown at the right moment", "A number people want to look at in private: a salary, a balance, a result", "A drop or a surprise with something under it worth a look"],
  examples: [
    { title: "Veil Reveal", controls: [], registry: ["veil-reveal"] },
    { title: "A private number", controls: ["Sign the letter"], registry: ["veil-reveal", "button"] },
    { title: "Sheer", controls: ["Meet them all, cover them all"], registry: ["veil-reveal", "button"] },
  ],
  registry: ["veil-reveal"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "What is under the veil. It gives the card its size, and is inert until the veil is off." },
        { name: "label", type: "string", description: "What is in there: \"Ida's new picture\". Names the group and is read out when it is shown or covered." },
        { name: "open / defaultOpen", type: "boolean", default: "false", description: "Whether the veil is off: controlled, or at first. A change from the page plays the whole move, and can turn round halfway." },
        { name: "onOpenChange", type: '(open, by: "drag" | "tap" | "button") => void', description: "The veil was pulled off or tapped, or the button was pressed. With `open` set, leave it false to refuse: the cloth falls back." },
        { name: "openLabel / closeLabel", type: "string", default: '"Lift the veil" / "Cover it again"', description: "The button under the card. `closeLabel={null}` leaves it out once the veil is off." },
        { name: "footer", type: "ReactNode", description: "Beside the button once the veil is off." },
        { name: "color", type: "string", default: "a grey of the theme", description: "Colour of the cloth: any CSS colour." },
        { name: "sheer", type: "number", default: "0", description: "How much shines through, 0 to 1. Above 0 the content is blurred until the veil is off, so words cannot be read through it." },
        { name: "gloss", type: "number", default: "0.5", description: "From matt linen (0) to satin (1)." },
        { name: "panelClassName / className", type: "string", description: "On the card (its size and corners), and on the whole." },
      ],
    },
  ],
  handles: [
    "The cloth is simulated: a grid of points that keep their distance, lying on the card with some grip. It folds, lies on itself where it is folded and shows its darker underside",
    "It is drawn on the GPU: woven threads, a sewn hem, satin light from the top left, and a soft shadow that grows as the cloth lifts. Colours follow the theme",
    "A tap snatches it off to the nearer side, a throw takes it the way it was going, and the button rolls it down from the top hem, or sideways where there is no room below",
    "Let go early and it eases back into the creases it was laid in",
    "It hangs 10 px over the card on every side, and flies up to 150 px past it. It never widens the page: near an edge it has less room, and fades instead of being cut",
    "Escape, a cancelled touch or a lost window drops the cloth and calls nothing. Up and down still scrolls the page by touch",
    "It sleeps when nothing moves, off screen and in a hidden tab, and lets go of the GPU when it leaves the page",
    "Without WebGL2, or when the browser takes the GPU away, a drawn cloth with the same creases covers the card and fades",
  ],
  states: [
    { state: "Covered", moves: "Nothing", timing: "-" },
    { state: "Pointer over it", moves: "The cloth comes up where the pointer is", timing: "About 200 ms" },
    { state: "Dragging", moves: "The pinched spot stays under the finger; the rest follows and folds", timing: "1:1" },
    { state: "Let go early", moves: "It drifts back into place", timing: "About 1.3 s" },
    { state: "Coming off", moves: "Tap, throw or button, each its own way", timing: "650 ms to 1 s" },
    { state: "Being covered", moves: "Falls from above, one side first", timing: "About 700 ms" },
    { state: "Reduced motion", moves: "The cover fades; no dragging, a tap opens it", timing: "200 ms" },
  ],
  worksWith: [
    { slug: "zipper-reveal", title: "Zipper reveal", note: "The same cloth in two halves with a zip." },
    { slug: "spoiler-dust", title: "Spoiler dust", note: "For words in the middle of a text." },
    { slug: "secret-field", title: "Secret field", note: "For keys and passwords in forms." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The button under the card takes the veil off and lays it back, says which it will do, and tells assistive tech whether the content is shown (aria-expanded). With `closeLabel={null}` it leaves once pressed, and the focus moves to the content. Dragging and tapping are extras for the pointer.",
        "Until the veil is off the content is inert: it cannot be focused, clicked, selected or read out. If the content had the focus when it is covered, the focus moves to the button.",
        "The state is announced politely after a press, a tap or a pull.",
      ],
    },
    {
      title: "It is a cover, not a lock",
      paragraphs: ["The content is in the page from the start, and a pulled corner shows a part of it. For anything people must not get at, render the children only once they may see them."],
    },
  ],
  whenToUse: ["One thing worth a moment, or a number people like to keep to themselves."],
  whenNotToUse: ["More than three or four on a page: each has its own GPU canvas.", "Words inside a paragraph: use [Spoiler Dust](/docs/spoiler-dust).", "Something people open every day: a plain show button is quicker."],
};

export default meta;
