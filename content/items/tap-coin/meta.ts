import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tap-coin",
  title: "Tap Coin",
  description:
    "A big metal coin that answers every tap: it tips toward the spot you pressed, sinks a little, shows its reeded rim and springs back flat, while a +N floats up from the finger. Several fingers can tap at once and Enter taps the middle. Out of taps it stays focusable and shakes; flat under reduced motion.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "Playful collect-and-earn screens: daily points, a charge that refills, a reward for showing up",
    "Live reactions where repeated taps are the point: applause for a talk, cheers on a stream, kudos for a teammate",
    "A tactile centrepiece for an onboarding moment or a game-like empty state",
  ],
  examples: [
    { title: "Tap coin", controls: ["Metal", "Gold Silver Primary", "Per tap", "1 5 25"], registry: ["tap-coin", "progress", "segmented-control", "motion"] },
    { title: "Applause jar", controls: [], registry: ["tap-coin", "motion"] },
  ],
  registry: ["tap-coin"],
  props: [
    {
      rows: [
        { name: "onTap", type: "(amount: number) => void", description: "Fires once per tap, from a pointer, a finger or the keyboard. The app keeps the total; refused taps do not fire it." },
        { name: "amount", type: "number", default: "1", description: "What one tap adds; shown in the floating label." },
        { name: "formatAmount", type: "(amount: number) => string", default: "(n) => `+${n}`", description: "Text of the floating label." },
        { name: "children", type: "ReactNode", description: "The stamped face: an icon (sized to the face), a mark or a short number." },
        { name: "size", type: "number", default: "176", description: "Diameter in px. The coin shrinks to fit a narrower container." },
        { name: "maxTilt", type: "number", default: "16", description: "Most the coin tips toward a press, in degrees, reached at the edge." },
        { name: "metal", type: "\"gold\" | \"silver\" | \"primary\"", default: "\"gold\"", description: "The metal. `primary` follows the theme; `--su-coin` and `--su-coin-ink` on a parent set any other colour." },
        { name: "disabled", type: "boolean", default: "false", description: "Out of taps: dimmed and aria-disabled but still focusable; a tap shakes it instead of counting." },
        { name: "aria-label / aria-describedby / …", type: "button attributes", default: "\"Tap the coin\"", description: "Name the action (\"Clap for this talk\") and point at the total so a screen reader hears what a tap does." },
      ],
    },
  ],
  handles: [
    "The coin tips toward the press point, the near edge going down, and its reeded rim shows on the far side; the tilt is written to CSS variables, so pressing never re-renders",
    "Letting go springs it back flat with a little overshoot; the table shadow slides with the tilt",
    "Each finger is its own tap, so two-thumb tapping counts both; capture is released on cancel or loss",
    "A refused tap shakes the coin and keeps focus on it, so a keyboard user never lands on the page when the taps run out",
    "The +N labels are decorative and capped at 20 on screen; announce the total from the app after the taps stop (both examples wait 600-700ms)",
  ],
  states: [
    { state: "Press", moves: "Tips toward the press, scales to 0.95", timing: "110ms ease-out" },
    { state: "Release", moves: "Springs back flat", timing: "spring, ~700ms" },
    { state: "Tap", moves: "+N floats up and fades", timing: "900ms" },
    { state: "Keyboard tap", moves: "Sinks flat in the middle, +N from the centre", timing: "120ms" },
    { state: "Disabled", moves: "Dimmed; a tap shakes it", timing: "360ms" },
    { state: "Reduced motion", moves: "No tilt, sink or shake; the +N fades in place", timing: "900ms fade" },
  ],
  worksWith: [
    { slug: "milestone-unlocked", title: "Milestone Unlocked", note: "Celebrate when the total crosses a goal." },
    { slug: "streak-card", title: "Streak Card", note: "Pair a daily tap with a streak to come back for." },
    { slug: "reaction-bar", title: "Reaction Bar", note: "Several quieter reactions instead of one big target." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The coin is a native button: Enter and Space tap it, and every tap fires `onTap` just as a pointer does. Give it a name that says what a tap does, and describe it with the running total. The floating labels are hidden from assistive tech, so announce the total in a polite live region once tapping pauses rather than on every tap.",
        "When taps run out the button stays in the tab order with aria-disabled, so focus never drops; the reason belongs in its description.",
      ],
    },
    {
      title: "Keep it honest",
      paragraphs: [
        "Tapping is fun when it feeds something real: points that unlock a perk, applause the speaker sees. Do not tie money or chance to it.",
      ],
    },
  ],
  whenToUse: ["A screen where repeated tapping is the interaction and each tap should feel physical."],
  whenNotToUse: [
    "A single confirm or purchase: use [Button](/docs/button) or [Hold Button](/docs/hold-button).",
    "Rating or liking something once: use [Reaction Bar](/docs/reaction-bar).",
  ],
};

export default meta;
