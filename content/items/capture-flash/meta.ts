import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "capture-flash",
  title: "Capture Flash",
  description:
    "The moment a picture of the screen is taken. A white flash, then the whole surface shrinks on a spring into a framed thumbnail in a bottom corner, where it waits a few seconds and slides out on its own. Swipe it towards its edge to send it away sooner, press it to open the shot, or use its small close button. Wrap any surface: a poster, a receipt, a chart someone wants to keep.",
  section: "Components",
  category: "Feedback",
  usedFor: [
    "Confirming that a receipt, a ticket or a boarding pass was saved as an image",
    "\"Copy as image\" and \"Save snapshot\" actions on charts and dashboards",
    "Bug-report and feedback tools that grab the current screen",
    "Device and camera mock-ups in onboarding and marketing pages",
  ],
  examples: [
    { title: "Capture Flash", controls: ["Corner", "Start End", "Flash", "White flash"], registry: ["capture-flash"] },
    { title: "Save a receipt", controls: [], registry: ["capture-flash", "button"] },
  ],
  registry: ["capture-flash"],
  props: [
    {
      title: "CaptureFlash",
      rows: [
        { name: "children", type: "ReactNode", description: "The surface being captured. It is drawn a second time inside the thumbnail, inert and hidden from screen readers; give any SVG ids in it a useId so the two copies do not share them." },
        { name: "corner", type: '"start" | "end"', default: '"start"', description: "Bottom corner the thumbnail docks in, following the text direction; it leaves towards that edge." },
        { name: "linger", type: "number", default: "4500", description: "Milliseconds the thumbnail waits before leaving. The wait pauses while it is hovered, focused or dragged, or the tab is hidden." },
        { name: "thumbScale", type: "number", default: "0.24", description: "Thumbnail size as a share of the frame." },
        { name: "flash", type: "boolean", default: "true", description: "The white flash on capture. Never shown with reduced motion." },
        { name: "trigger", type: "boolean", default: "true", description: "The built-in button at the bottom of the frame. Turn it off and call capture() through the ref from a control of your own." },
        { name: "label", type: "string", default: '"Screenshot"', description: "Words on the built-in button." },
        { name: "hint", type: "string", default: '"Swipe it away or wait"', description: "Shown over the button while a thumbnail is up. Empty hides it." },
        { name: "announcement", type: "string", default: '"Screenshot taken"', description: "Said politely on each capture. Empty says nothing." },
        { name: "onCapture / onDismiss", type: "() => void", description: "Run when a shot is taken and when its thumbnail has gone. The component draws the moment, not the file: start your own export (a canvas render, a server snapshot) in onCapture." },
        { name: "onOpen", type: "() => void", description: "Makes the thumbnail a button (\"Open screenshot\"). It runs, then the thumbnail leaves." },
        { name: "ref", type: "Ref<{ capture(), dismiss() }>", description: "Take or dismiss a shot from outside." },
        { name: "className / style", type: "string / CSSProperties", description: "On the frame. It fills its parent unless you size it here, for example aspect-[9/13] w-full." },
      ],
    },
  ],
  handles: [
    "A new shot while a thumbnail is still up replaces it and starts the wait again",
    "Dragging the wrong way meets a stiff rubber band; a short drag or a cancelled touch springs back to the corner",
    "When the thumbnail leaves with focus on it, focus goes back to whatever took the shot (the built-in button, or your own), so it is never lost",
    "Vertical page scrolling still works over the thumbnail on touch screens; only sideways drags move it",
  ],
  states: [
    { state: "Flash", moves: "A white layer fades from 90% to nothing", timing: "450ms" },
    { state: "Shrink", moves: "The copy of the surface scales into the corner on a bouncy spring, its corners rounding and a white frame closing in", timing: "670ms, after 120ms" },
    { state: "Swipe", moves: "The thumbnail follows the finger towards its edge", timing: "live" },
    { state: "Leave", moves: "It slides off past the edge and fades", timing: "280ms" },
    { state: "Reduced motion", moves: "No flash and no shrink: the thumbnail fades in at its corner and leaves at once", timing: "180ms" },
  ],
  worksWith: [
    { slug: "toast", title: "Toast", note: "A plain confirmation when no picture is involved." },
    { slug: "copy-button", title: "Copy Button", note: "Copying text instead of an image." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "The built-in button takes the shot. The thumbnail's close button (and its open button, when onOpen is given) follow in Tab order; Escape, Delete or Backspace dismiss it while focus is on either.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The flash and the copy are decorative and hidden from screen readers; a polite status says the shot was taken. The thumbnail's controls sit in a group named \"Screenshot\" and stay put while you are on them, because focus pauses the wait.",
        "The flash is a single fade, not a strobe, and is never shown when reduced motion is on.",
      ],
    },
  ],
  whenToUse: [
    "An action that really produces an image of what is on screen, where seeing it fly into a corner confirms what was kept.",
  ],
  whenNotToUse: [
    "Saving data rather than a picture: confirm with a [Toast](/docs/toast).",
    "Content that changes every second, such as video: the copy in the thumbnail keeps changing too.",
  ],
};

export default meta;
