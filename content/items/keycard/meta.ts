import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "keycard",
  title: "Keycard",
  description:
    "An access card in a swipe reader. Drag the card through the channel, flick it, or just tap it or press Enter and it makes the swipe by itself. The reader lamp turns amber while your check runs, then green to let someone in or red with a shake to refuse, and the plate says it in words.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "Unlock steps that should feel physical: opening a door, a locker or a tool crib in a facilities or kiosk app",
    "Badge-in and clock-in moments in shift, visitor and event check-in screens",
    "Demos and onboarding for access-control products, where the reader shows the answer of a real check",
  ],
  examples: [
    { title: "Server room door", controls: ["Reader", "Lets in Refuses", "Card", "Slate Teal Plum"], registry: ["keycard", "segmented-control"] },
    { title: "A valid and an expired card", controls: [], registry: ["keycard"] },
  ],
  registry: ["keycard"],
  props: [
    {
      rows: [
        { name: "holder / detail / issuer / code", type: "string", description: "What the card prints: the name (with its initials in the corner), a second line, the small print at the top, and a code bottom right. They are also the card's accessible name after the action." },
        { name: "onSwipe", type: "() => boolean | Promise<boolean>", description: "Decides each swipe: true grants, false refuses. A promise keeps the lamp amber until it settles; a throw counts as refused. Omitted, every swipe is granted." },
        { name: "label", type: "string", default: "\"Swipe card\"", description: "The action, read before the card's text: \"Swipe card: Noor Halvorsen, Facilities…\"." },
        { name: "labels", type: "Partial<{ idle; reading; granted; denied; short }>", description: "The reader plate's words for each state, and the hint after a swipe that stopped half way." },
        { name: "resetAfter", type: "number", default: "3000", description: "Milliseconds before a granted or refused reader is ready again. 0 keeps the result on the plate." },
        { name: "tone", type: "\"slate\" | \"teal\" | \"plum\"", default: "\"slate\"", description: "Colour of the card's plastic." },
        { name: "disabled / className / style", type: "boolean / string / CSSProperties", description: "Locks the card; the root's class and style." },
      ],
    },
  ],
  handles: [
    "No gesture required: a tap, a click, Enter or Space runs the whole swipe, so people who cannot drag get the same result (WCAG 2.5.1 and 2.5.7)",
    "A drag reads the card once it covers 60% of the channel or is flicked fast; a short drag springs back, and one past a fifth of the way shows and says 'Swipe the whole card through'",
    "Vertical swipes over the card still scroll the page; the drag only starts after a sideways move, and a drag never also counts as a tap",
    "One swipe at a time: input during a read is ignored, the card stays focused and reports aria-disabled until the answer is in",
    "Reading, granted, refused and the hint are announced once each, politely; the plate is also the card's description",
    "Right-to-left pages swipe the other way",
  ],
  states: [
    { state: "Swipe", moves: "Card runs through the channel to the far end", timing: "420ms ease-out" },
    { state: "Reading", moves: "Lamp amber; the card comes back out once the answer is in", timing: "520ms ease-in-out" },
    { state: "Granted", moves: "Lamp green, plate reads the grant", timing: "until resetAfter" },
    { state: "Refused", moves: "Lamp red and the card shakes side to side", timing: "360ms" },
    { state: "Short drag", moves: "Card springs back; hint on the plate", timing: "280ms spring" },
    { state: "Reduced motion", moves: "No travel or shake: the lamp and the words change in place; a drag still follows the finger", timing: "instant" },
  ],
  worksWith: [
    { slug: "padlock-toggle", title: "Padlock Toggle", note: "Locking and unlocking a setting rather than a door." },
    { slug: "slide-to-run", title: "Slide to Run", note: "A plain slide gesture for confirming an action." },
    { slug: "take-a-number", title: "Take a Number", note: "Another front-desk piece from the same family." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a real button named by the action followed by what it prints, so voice users can say what they see. Its description is the reader plate, and a polite live region reads each change in the plate once.",
        "The result is never colour alone: the plate says granted or refused in words; the lamp and the shake add to it.",
      ],
    },
    {
      title: "Deciding a swipe",
      paragraphs: [
        "`onSwipe` starts the moment the card is swiped, not after the animation, so a fast check is ready by the time the card comes back out. Keep the real check on your server; the card only shows its answer.",
      ],
    },
  ],
  whenToUse: ["A moment of access (a door, a locker, a check-in) that benefits from feeling like the real thing, with a real check behind it."],
  whenNotToUse: [
    "Signing in to an account: use a sign-in form or a passkey prompt.",
    "Confirming a destructive action: use [Slide to Run](/docs/slide-to-run) or a confirmation dialog.",
  ],
};

export default meta;
