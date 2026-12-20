import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "cooldown-button",
  title: "Cooldown Button",
  description:
    "A button for actions that cost something each time (resend a code, retry a payment, ping someone) that waits longer after each attempt, shows the countdown and the reason in place, and locks with a clear message once the attempts run out. The wait is a deadline kept for the tab's session, so a reload does not reset it and a hidden tab does not drift.",
  section: "Blocks",
  category: "Safeguards",
  usedFor: ["Resend code and resend invite buttons", "Retry buttons for payments, exports and webhooks", "Nudge and reminder buttons that should not be spammed"],
  examples: [
    { title: "Cooldown Button", controls: ["Send", "Sends Fails", "Session", "Start over"], registry: ["cooldown-button"] },
    { title: "Sent on arrival", controls: [], registry: ["cooldown-button"] },
  ],
  registry: ["cooldown-button"],
  props: [
    {
      title: "CooldownButton",
      rows: [
        { name: "cooldownKey", type: "string", default: "required", description: "Stable key for the action (\"resend-code:+84…\"); the wait is kept under it in sessionStorage." },
        { name: "onAction", type: "() => unknown", default: "required", description: "The action. A promise shows the pending label; a rejection does not count, and its message is shown." },
        { name: "cooldowns", type: "number[]", default: "[30, 60, 120]", description: "Seconds after each attempt; the last repeats." },
        { name: "maxAttempts / warnAt", type: "number", default: "5 / 2", description: "Attempts before it locks for the session; show the tries left once this few remain." },
        { name: "startCoolingDown", type: "boolean", default: "false", description: "Count the page opening as the first attempt (the code was sent on arrival)." },
        { name: "variant / size", type: "ButtonVariant / ButtonSize", default: "\"secondary\" / \"md\"", description: "The kit Button look." },
        { name: "messages", type: "Partial<CooldownMessages>", description: "Every visible and spoken string; `{time}` is the wait." },
        { name: "className / buttonClassName", type: "string", description: "The wrapper and the button." },
      ],
    },
    { title: "Helpers", rows: [{ name: "clearCooldown / readCooldown / cooldownFor / formatWait", type: "functions", description: "Forget a wait (after the code was verified), read one, the wait for the nth attempt, and the 1:05 format." }] },
  ],
  handles: [
    "Each attempt waits longer; the countdown replaces the label inside the button, whose width never changes.",
    "The wait is an absolute deadline in sessionStorage: a reload keeps counting, a background tab does not drift, a new tab starts fresh. A stored deadline from the future (a clock change, edited storage) is capped at the longest step.",
    "Ignores presses until the saved state is read after mount, so a fast click cannot skip a wait a reload should have kept.",
    "Stays focusable while waiting or locked (aria-disabled); a press then shakes once and says how long is left or why it is locked.",
    "A draining band behind the label shows the wait; it resumes where it was after a reload and stays still under reduced motion.",
    "Says why you wait, warns when few tries are left, announces once when you can try again, and locks with a clear message at the limit.",
  ],
  states: [
    { state: "Pending", moves: "Spinner and the pending label", timing: "until the promise settles" },
    { state: "Waiting", moves: "The band drains behind the label", timing: "the wait, linear" },
    { state: "Pressed while waiting", moves: "One small shake", timing: "320ms" },
    { state: "Reduced motion", moves: "Band still at the remaining share; no shake", timing: "0ms" },
  ],
  worksWith: [
    { slug: "verify-email", title: "Verify Email", note: "A full code step with its own resend." },
    { slug: "two-step-button", title: "Two Step Button", note: "For a destructive action that needs a second press instead." },
  ],
  notes: [{ title: "Rate-limit on the server", paragraphs: ["The cooldown lives in this tab. A new tab or cleared storage starts over, so the server must enforce its own limits; this button keeps honest people from tapping twice."] }],
  whenToUse: ["Any action that costs money, sends something, or is rate-limited on the server."],
  whenNotToUse: ["A destructive action that needs confirmation: use [Two Step Button](/docs/two-step-button)."],
};

export default meta;
