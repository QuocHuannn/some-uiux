import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "trial-banner",
  title: "Trial Banner",
  description:
    "Where a free trial stands, without blocking anything: a ring that drains as the days run out, a line on which plan the workspace drops to and what it gives up, and one button to keep the plan. Three shapes share one state: a thin strip above the app, a sidebar card that also lists what goes, and a header chip that shows that card. Turns amber and names the end day in the last days, shows what is on hold once the trial is over, and confirms when billing is saved. Hide it for a while or dismiss it and a pill stays behind to bring it back.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["A free trial counting down at the top of an app", "The foot of a sidebar in a trial workspace", "A small trial chip in a dense header", "Telling a workspace its trial is over without locking it out"],
  examples: [
    { title: "Trial Banner", controls: ["Shape", "Trial", "Card is declined"], registry: ["trial-banner", "segmented-control", "switch"] },
    { title: "Sidebar and header", controls: [], registry: ["trial-banner"] },
  ],
  registry: ["trial-banner"],
  props: [
    {
      rows: [
        { name: "variant", type: '"banner" | "card" | "pill"', default: '"banner"', description: "banner: a thin strip above the app content. card: the list version, for a sidebar. pill: a compact header chip; pressing it shows the card in a popover anchored to it." },
        { name: "daysLeft", type: "number", description: "Days remaining as a whole number; at zero or below the trial counts as over. No clock is read inside, so server and client render the same." },
        { name: "trialDays", type: "number", default: "14", description: "Length of the trial; the ring shows daysLeft out of it." },
        { name: "endsAt", type: "Date | number | string", description: "The last day, formatted in UTC for the copy (\"On Apr 16\", \"Friday, Apr 16\"). Without it the copy counts days." },
        { name: "warnAt", type: "number", default: "3", description: "From this many days left: amber ring and border, and a line that names the weekday it ends." },
        { name: "plan / fallback", type: "string", default: '"Team" / "Free"', description: "The plan on trial and the one the workspace moves to after it." },
        { name: "workspace", type: "string", default: '"This workspace"', description: "Named in the ended state: \"Fernhill Print Co. is on Starter now\"." },
        { name: "atStake", type: "string", description: "A few words for the banner line, such as \"brand kits and guest reviews\". A long phrase wraps the banner onto a third line." },
        { name: "losses", type: "TrialLoss[]", description: "{ id, label, detail?, icon? } rows for the card: what the fallback plan lacks. A lock marks each once the trial is over, a check once paid." },
        {
          name: "onUpgrade",
          type: "(signal: AbortSignal) => Promise<void> | void",
          description: "The main action (Add billing details, or Get <plan> back once over). Resolve once billing is saved and the paid state takes over; reject and the error's message shows with Try again. Without it the save is simulated and the announcement says nothing was charged.",
        },
        { name: "onSeePlans / onManageBilling", type: "() => void", description: "See plans beside the main action, and Billing settings in the paid state. Each button is hidden when its callback is missing." },
        { name: "onSnooze", type: "(snooze: { id, days, label }) => void", description: "A pick from the hide menu: a day, 3 days, or until the warning starts (offered only when they make sense for the days left). Store days and stop rendering it until they pass." },
        { name: "onDismiss", type: "() => void", description: "The close button. Store it on your side." },
        { name: "afterHide", type: '"pill" | "nothing"', default: '"pill"', description: "What stays after hiding or dismissing: the pill, which reopens the full shape, or nothing." },
        { name: "dismissible / hideable", type: "boolean", default: "true", description: "Show the close button and the hide menu (banner and card)." },
      ],
    },
    {
      title: "Helpers",
      rows: [
        { name: "trialState(daysLeft, warnAt?)", type: '"active" | "warning" | "ended"', description: "The same state the banner shows, for gating other UI." },
        { name: "trialSnoozes(daysLeft, warnAt?)", type: "TrialSnooze[]", description: "The hide choices offered for a given number of days left." },
      ],
    },
  ],
  handles: [
    "Drains the ring to the share of the trial left, with the days inside it, and moves it to the new length when the days change",
    "Says which plan comes next and what the workspace gives up, from a short phrase on the banner and a list on the card",
    "Turns amber in the last days and names the weekday it ends, shows a lock on each held feature once the trial is over, and a check once billing is saved",
    "Keeps the main action focusable while it saves, shows the payment error with Try again, and confirms the paid state",
    "Folds into a pill after Hide or Dismiss and hands focus to it; the pill brings the full shape back and focuses the main action",
  ],
  states: [
    { state: "Days change", moves: "The ring's arc glides to its new length; its colour follows the tone", timing: "410ms spring, colour 160ms" },
    { state: "State change", moves: "Title, line, list heading and the number inside the ring settle in with a 4px rise", timing: "180ms" },
    { state: "Saving", moves: "Spinner and a sweep across the main button", timing: "until the callback settles" },
    { state: "Reduced motion", moves: "The ring jumps to its length and text swaps in place; every state stays", timing: "instant" },
  ],
  worksWith: [
    { slug: "upgrade-gate", title: "Upgrade Gate", note: "The dialog for a feature the trial or plan does not include." },
    { slug: "quota-banner", title: "Quota Banner", note: "For a used-up allowance in a chat rather than a trial running out." },
    { slug: "billing-toggle", title: "Billing Toggle", note: "On the plans page that See plans opens." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The banner and the card are regions named after the trial (\"Studio trial\"). The ring is hidden from screen readers since the copy states the days, and every tone change also changes the copy, so nothing depends on colour alone.",
        "A polite live region says when billing is saving, saved (or simulated), failed, and when the banner is hidden, dismissed or shown again. The main button keeps focus while it saves. Once paid, focus moves to the title; after Hide or Dismiss it moves to the pill, and the pill hands it to the main action when it reopens the banner.",
        "The hide menu is a menu button with arrow keys and Escape; the pill's popover closes on Escape and returns focus to the pill.",
      ],
    },
  ],
  whenToUse: ["A trial that should stay visible with a calm path to pay.", "An ended trial where the workspace keeps working on a smaller plan."],
  whenNotToUse: ["A feature the plan does not include: use [Upgrade Gate](/docs/upgrade-gate).", "A used-up allowance of messages or credits: use [Quota Banner](/docs/quota-banner)."],
};

export default meta;
