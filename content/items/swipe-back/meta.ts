import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "swipe-back",
  title: "Swipe Back",
  description:
    "A detail screen you can drag back from its edge while seeing where you will land. Pull from the start edge and the screen shrinks a little in your hand and follows the finger, while the screen underneath grows back to full size and brightens. A round arrow rides along and fills in once the pull is far enough; let go there, or flick, and it goes, let go early and it springs home. The back button and Escape take the same path, and the parent can refuse a back, for unsaved changes say.",
  section: "Components",
  category: "Navigation",
  usedFor: [
    "List and detail screens inside a phone-sized panel or a mobile web app",
    "Drill-down settings where a back gesture should feel native",
    "Side panels and inspectors that open over the list they came from",
    "Product tours and mock-ups of mobile navigation",
  ],
  examples: [
    { title: "Swipe Back", controls: ["Arrow", "Show the arrow that follows the finger"], registry: ["swipe-back"] },
    { title: "Holding back for unsaved changes", controls: [], registry: ["swipe-back", "switch", "button"] },
  ],
  registry: ["swipe-back"],
  props: [
    {
      title: "SwipeBack",
      rows: [
        { name: "open", type: "boolean", description: "Whether the detail screen is showing. It slides in when this turns true and out when it turns false, from wherever it is." },
        { name: "onBack", type: "() => void", description: "Called for a committed swipe, the back button and Escape. Set open to false here, or leave it true to refuse: the screen springs home." },
        { name: "behind", type: "ReactNode", description: "The screen underneath. It is inert and hidden from screen readers while the detail covers it." },
        { name: "children", type: "ReactNode", description: "The detail screen. It scrolls on its own, and vertical scrolling keeps working on touch screens." },
        { name: "edge", type: "number", default: "24", description: "Width in px of the strip along the start edge (the left, or the right in right-to-left pages) where a drag can begin. Buttons and fields in the strip keep their own presses." },
        { name: "commitAt", type: "number", default: "0.3", description: "Share of the width a pull must reach to go back; a fast flick counts its momentum." },
        { name: "peekScale", type: "number", default: "0.88", description: "How small the detail gets in the hand." },
        { name: "arrow", type: "boolean", default: "true", description: "The round arrow that follows the finger and fills in once the pull counts." },
        { name: "className / detailClassName / style", type: "string / string / CSSProperties", description: "On the frame (give it a size) and on the detail surface." },
      ],
    },
    {
      title: "SwipeBackButton",
      rows: [
        { name: "children", type: "ReactNode", default: '"Back"', description: "Name the screen it returns to. A chevron comes first, mirrored in right-to-left pages." },
        { name: "onClick", type: "(event) => void", description: "Runs first; call preventDefault to stop the back." },
        { name: "…button props", type: "ButtonHTMLAttributes", description: "Spread onto the button." },
      ],
    },
    {
      title: "useSwipeBack",
      rows: [{ name: "back", type: "() => void", description: "Asks to go back from any control inside the detail, the same way the button does." }],
    },
  ],
  handles: [
    "A screen still gliding in or out can be caught anywhere and dragged, and it keeps its speed when let go",
    "Focus moves into the detail when it opens and back to the button that opened it when it closes, also when the detail closes from inside (a Save button)",
    "A refused back springs the screen home instead of leaving it half off; the parent can ask a question first",
    "The drag tilts slightly with vertical movement of the finger, so it feels held rather than slid on a rail",
  ],
  states: [
    { state: "Open", moves: "The detail slides in from the far edge and the screen below shrinks back and dims", timing: "spring (stiffness 420, damping 38)" },
    { state: "Pull", moves: "The detail follows the finger and shrinks towards 0.88; the screen below grows and brightens with the pull", timing: "live" },
    { state: "Arrow", moves: "The arrow slides out with the pull and fills in solid, a little larger, once the pull counts", timing: "150ms fill" },
    { state: "Go back", moves: "The detail continues off the far edge at the speed it was let go", timing: "same spring" },
    { state: "Spring home", moves: "A short pull returns to full size", timing: "same spring" },
    { state: "Reduced motion", moves: "No glides: open and back are instant; the drag still follows the finger", timing: "instant" },
  ],
  worksWith: [
    { slug: "sheet-stack", title: "Sheet Stack", note: "Drill-down levels as sheets over the page instead of full screens." },
    { slug: "column-browser", title: "Column Browser", note: "The same hierarchy side by side on wide screens." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "SwipeBackButton is an ordinary button; Escape anywhere inside the detail goes back too, unless something inside used the key first (an open menu, say). The detail itself takes focus when it opens, so the next Tab reaches its first control.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The detail is a region; while it is open the screen underneath is inert and hidden from screen readers, and while it is closed the detail is gone from the page. The arrow is decorative.",
        "The gesture is never the only way back: always render a SwipeBackButton (or a control calling useSwipeBack) in the detail.",
      ],
    },
  ],
  whenToUse: [
    "A list and its detail in a narrow frame, where people expect a back gesture from the edge.",
  ],
  whenNotToUse: [
    "Wide layouts that can show both at once: use a split view or a [Column Browser](/docs/column-browser).",
    "Deep stacks of small choices: [Sheet Stack](/docs/sheet-stack) keeps the path in view.",
  ],
};

export default meta;
