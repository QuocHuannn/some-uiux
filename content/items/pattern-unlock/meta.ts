import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "pattern-unlock",
  title: "Pattern Unlock",
  description:
    "A grid of dots joined in one stroke to unlock something. The line glows behind the finger, every dot it catches swells and ripples, and a dot jumped over on a straight run is caught as well. A wrong pattern turns red and shakes; a right one turns green. Keyboard users link dots with the number keys or the arrows and Space, and screen readers only ever hear how many dots are linked.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "A playful lock in front of a demo, a kiosk screen or a shared tablet",
    "Confirming a sensitive step on a device you already trust",
    "Setting or changing a pattern, drawn twice to confirm",
    "Teaching screens that need a believable device lock",
  ],
  examples: [
    { title: "Pattern Unlock", controls: ["Pattern", "Hook Zigzag Cup Ring", "Grid", "3 × 3 4 × 4", "Privacy", "Hide the line while drawing"], registry: ["pattern-unlock"] },
    { title: "Lock-out after three tries", controls: [], registry: ["pattern-unlock"] },
    { title: "Set a new pattern", controls: [], registry: ["pattern-unlock", "button"] },
  ],
  registry: ["pattern-unlock"],
  props: [
    {
      title: "PatternUnlock",
      rows: [
        { name: "verify", type: "(pattern: number[]) => boolean | Promise<boolean>", description: "Required. Gets the finished pattern as dot indices, row by row from the top left, and says whether it opens. While a promise is pending the line under the board reads the checking text." },
        { name: "onUnlock", type: "(pattern) => void", description: "Runs once the green state has shown for successHold; the board is clear again by then." },
        { name: "onFail", type: "(pattern) => void", description: "Runs on a wrong pattern, for counting tries. Patterns under minLength do not count." },
        { name: "grid", type: "3 | 4 | 5", default: "3", description: "Dots per side. The number keys only link dots on a 3 × 3 grid; the arrows work on all of them." },
        { name: "minLength", type: "number", default: "4", description: "Shorter patterns are turned down with tooShortText and never reach verify." },
        { name: "hidden", type: "boolean", default: "false", description: "Draws no line and lights no dot while drawing, for use where others can see the screen, and the keyboard ring does not follow the number keys. The line under the board still counts the dots. Arrow-key entry still shows its ring, since it is the only way to see where you are." },
        { name: "disabled", type: "boolean", default: "false", description: "Ignores input (a lock-out, say) but stays focusable, and shows prompt so the reason can be read." },
        { name: "size", type: "number", default: "264", description: "Largest width of the board in px. It shrinks with its container below that." },
        { name: "errorHold / successHold", type: "number", default: "900 / 1200", description: "Milliseconds the red or green state stays before the board clears." },
        { name: "prompt", type: "ReactNode", default: '"Draw your pattern"', description: "The line under the card's top edge while nothing is drawn, and the reason shown while disabled." },
        { name: "errorText / successText / checkingText", type: "string", default: '"Wrong pattern. Try again." / "Unlocked" / "Checking…"', description: "Words for each result. The error and success words are also announced." },
        { name: "tooShortText", type: "(min) => string", default: '"Connect at least 4 dots"', description: "Shown and announced for a pattern under minLength." },
        { name: "countText", type: "(count) => string", default: '"3 dots linked"', description: "The running count, shown while drawing and announced after each dot. Keep positions out of it." },
        { name: "label", type: "string", default: '"Pattern lock"', description: "Accessible name of the board." },
        { name: "className / style", type: "string / CSSProperties", description: "On the card. Drop its border and padding with classes to sit the board in a surface of your own." },
      ],
    },
  ],
  handles: [
    "A straight run over a dot that is not linked yet links it on the way, so a quick stroke along an edge never skips the middle",
    "A pointer that leaves the board keeps drawing (the board holds the pointer until release); a cancelled touch clears the board instead of counting as a wrong try",
    "Async checks: the board waits with the line still drawn, and a change of grid or a lock-out in the meantime drops the late answer",
    "The board scales with its container and keeps the dots' hit areas in proportion, so a 390px phone gets the same feel as a desktop",
  ],
  states: [
    { state: "Link", moves: "The dot swells to 1.5× on a bouncy curve and a ripple spreads from it; the line reaches it", timing: "670ms swell, 450ms ripple" },
    { state: "Wrong", moves: "Line and dots turn red and the board shakes side to side", timing: "180ms colour, 420ms shake, holds 900ms" },
    { state: "Too short", moves: "Same as wrong, with its own words, and it does not call onFail", timing: "holds 900ms" },
    { state: "Right", moves: "Line and dots turn green and an open lock appears beside the words", timing: "180ms, holds 1200ms" },
    { state: "Reduced motion", moves: "No ripple, swell or shake; colours and words still change", timing: "instant" },
  ],
  worksWith: [
    { slug: "otp-input", title: "OTP Input", note: "A code entry for when a pattern is too playful." },
    { slug: "padlock-toggle", title: "Padlock Toggle", note: "Locks and unlocks a setting with one press." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "The board is one Tab stop. On a 3 × 3 grid the number keys 1 to 9 link a dot directly, counted like reading a page from the top left. On any grid the arrow keys move a ring from dot to dot (Home and End jump to the row's ends) and Space links the ringed dot. Backspace removes the last dot, Enter checks and Escape clears.",
        "The ring only shows while the board has keyboard focus, so a touch or mouse user never sees it.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The board is an application region with its own instructions, so screen readers pass the keys through. The dots and the line are hidden from them: one polite region says the count after each change (\"3 dots linked\") and the result, never a position, the same way a password field reads out dots instead of letters.",
        "Results are told in words and a lock icon as well as colour. Red and green both meet contrast on the card in light and dark themes.",
      ],
    },
  ],
  whenToUse: [
    "A demo, a kiosk or a teaching screen that wants a lock people recognise and enjoy using.",
    "A second step on a device that is already signed in, where speed matters more than strength.",
  ],
  whenNotToUse: [
    "Protecting an account: patterns are easy to guess and to watch. Use a password, a passkey or a one-time code ([OTP Input](/docs/otp-input)).",
    "A yes or no confirmation: a [Hold Button](/docs/hold-button) is quicker and clearer.",
  ],
};

export default meta;
