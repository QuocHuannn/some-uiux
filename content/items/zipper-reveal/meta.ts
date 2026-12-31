import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "zipper-reveal",
  title: "Zipper Reveal",
  description: "Two halves of woven cloth, zipped shut over your content. Pull the slider down: the teeth part one by one behind it, the cloth gives way in folds and the pull swings after your finger. Past halfway it runs on by itself, and at the bottom the halves slide away. A button does the same without dragging, and zips it up again.",
  section: "Components",
  category: "Effects",
  usedFor: ["Product drops and launches people open themselves", "Members-only or early-access content, with the page deciding who gets in", "A release note or a gift that deserves a moment"],
  examples: [
    { title: "Zipper Reveal", controls: [], registry: ["zipper-reveal", "button"] },
    { title: "What's new", controls: [], registry: ["zipper-reveal"] },
    { title: "For members", controls: ["Member"], registry: ["zipper-reveal", "switch", "button"] },
  ],
  registry: ["zipper-reveal"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "What is under the cloth. It gives the panel its height, and is inert until opened." },
        { name: "label", type: "string", description: "What is in there: \"The winter drop\". Names the group and is read out when it opens or closes." },
        { name: "open / defaultOpen", type: "boolean", default: "false", description: "Controlled or first state. A change plays the whole zip, and can turn round halfway." },
        { name: "onOpenChange", type: '(open, by: "drag" | "key" | "button") => void', description: "The zip was pulled to the bottom, or the button was pressed. With `open` set, leave it false to refuse: the zip runs back up." },
        { name: "openLabel / closeLabel", type: "string", default: '"Unzip" / "Zip it up again"', description: "The button under the panel. `closeLabel={null}` leaves it out once open." },
        { name: "sliderLabel", type: "string", default: '"Zipper"', description: "Name of the slider for screen readers." },
        { name: "footer", type: "ReactNode", description: "Beside the button once it is open." },
        { name: "color", type: "string", default: "a grey of the theme", description: "Colour of the cloth: any CSS colour." },
        { name: "print / printColor", type: "string", description: "Words sewn onto the left half, one per line, and their colour. They fold with the cloth." },
        { name: "metal", type: '"silver" | "brass" | "black"', default: '"silver"', description: "The teeth, the slider and the pull." },
        { name: "finish", type: "number", default: "0.5", description: "How far down letting go runs on to the bottom, 0 to 1. A quick pull does too." },
        { name: "panelClassName / className", type: "string", description: "On the panel (its height and corners), and on the whole." },
      ],
    },
  ],
  handles: [
    "The cloth is simulated: a grid of points on each half, held at the outer edge and at the zip. Where the slider lets go, the edge is pulled aside and the cloth behind it folds",
    "It is drawn on the GPU with a real twill weave, light from the top left and a soft shadow on your content. Colours follow the theme and change with it",
    "The slider follows the finger one to one, up and down. Let go past halfway, or with a flick, and it runs on; short of that it goes back up",
    "Escape, a cancelled touch or a lost window zips it back up and calls nothing",
    "Opening and closing can be turned round at any moment",
    "Your content stays normal page content underneath: text can be selected, buttons work, search engines read it",
    "It sleeps when nothing moves, off screen and in a hidden tab, and lets go of the GPU when it leaves the page",
    "Without WebGL2, or when the browser takes the GPU away, the halves are plain woven panels that part along the same line",
  ],
  states: [
    { state: "Closed", moves: "Nothing", timing: "-" },
    { state: "Dragging", moves: "Slider and teeth with the finger; the cloth folds behind", timing: "1:1" },
    { state: "Let go early", moves: "The slider goes back up and knocks on the stop", timing: "About 300 ms" },
    { state: "Opening", moves: "The slider runs down, then the halves slide away", timing: "About 1.2 s" },
    { state: "Closing", moves: "The halves come back, then the zip goes up", timing: "About 1.8 s" },
    { state: "Reduced motion", moves: "The cover fades; the slider can still be dragged", timing: "200 ms" },
  ],
  worksWith: [
    { slug: "veil-reveal", title: "Veil reveal", note: "The same cloth as one loose sheet you pull off." },
    { slug: "scratch-reveal", title: "Scratch reveal", note: "A foil to rub off, for codes and coupons." },
    { slug: "switch", title: "Switch", note: "For the condition that lets people in." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The button under the panel opens and closes it, says which it will do, and tells assistive tech whether the content is shown (aria-expanded).",
        "The slider is a real vertical slider: arrow keys move it a tenth, Page Up and Page Down more, Home closes it, and End, Enter or Space opens it.",
        "Until it is open the content is inert: it cannot be focused, clicked, selected or read out. After opening with the slider, or with a button that then leaves, the focus moves to the content; if the content had the focus when it closes, it moves to the button.",
        "The state is announced politely after a press or a pull.",
      ],
    },
    {
      title: "It is a cover, not a lock",
      paragraphs: ["The content is in the page from the start. For anything people must not get at before they are allowed to, render the children only once they are."],
    },
  ],
  whenToUse: ["One thing worth a moment: a drop, a menu, a present, a first look."],
  whenNotToUse: ["Content people come back to every day: it gets in the way the second time.", "More than one or two on a page: each has its own GPU canvas.", "Coupon codes and answers: [Scratch Reveal](/docs/scratch-reveal) is quicker."],
};

export default meta;
