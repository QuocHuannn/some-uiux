import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ai-feature-launch",
  title: "AI Feature Launch",
  description:
    "The card people see the first time they open your product after an AI feature ships. A small preview plays what the feature does, above a title, one sentence and three benefits. Page dots step through the tour on their own until the reader presses, types or tabs into the card, and the active dot fills as its preview runs. Under the tour sits the switch that turns the feature on for the whole workspace: it moves at once, saves in the background, can be flipped back to cancel, and puts the old value back with a message if the save fails. Members who cannot change it see who can, and can still try the feature.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Announcing a new AI feature in the product", "Workspace-wide opt-in run by admins", "A first-run what's new card or dialog", "Launch clips and screenshots"],
  examples: [
    { title: "AI Feature Launch", controls: ["Viewer", "Admin Member", "Saving", "Succeeds Slow, flip again to cancel Fails"], registry: ["ai-feature-launch", "segmented-control"] },
    { title: "Your own steps", controls: [], registry: ["ai-feature-launch"] },
    { title: "Edge cases", controls: ["Case", "Long text One step, already on No steps"], registry: ["ai-feature-launch", "segmented-control"] },
  ],
  registry: ["ai-feature-launch"],
  props: [
    {
      rows: [
        { name: "steps", type: "LaunchStep[]", default: "AI_FEATURE_LAUNCH_STEPS", description: "The tour: { id, title, description, benefits, demo?, posterTime? }. benefits holds up to three { icon?, label } rows. demo is a node or a function of (time, duration) in ms; posterTime is the still frame shown with reduced motion (default 60% of the loop). The samples cover notes to tasks, reply drafts and filling a column." },
        { name: "step / defaultStep / onStepChange", type: "number / number / (index) => void", default: "0", description: "The visible step, controlled or not. onStepChange fires for dots, arrow keys and autoplay alike." },
        { name: "autoPlay", type: "boolean", default: "true", description: "Moves to the next step each time a preview loop ends. A press, key or focus inside the card ends it for good, a mouse over the card holds the current step, and reduced motion turns it off." },
        { name: "stepDuration", type: "number", default: "6400", description: "Length of one preview loop in ms (at least 1000). The sample previews scale to it." },
        { name: "workspaceName / memberCount", type: "string / number", default: '"Fernhill" / 36', description: "Used in the switch label, the note under it and the announcements." },
        { name: "canManage", type: "boolean", default: "true", description: "false disables the switch and says an admin has to change it. The primary action keeps working." },
        { name: "enabled / defaultEnabled", type: "boolean", default: "false", description: "The workspace setting. When controlled, set enabled to the new value once onEnabledChange resolves." },
        { name: "onEnabledChange", type: "(enabled, signal) => Promise<void> | void", description: "Saves the setting while the switch already shows the new value. Flipping again aborts signal and keeps the old value; a rejection restores it and shows the error's message. Left out, a 0.9s save is simulated and announced as such." },
        { name: "onTry", type: "(signal) => Promise<void> | void", description: "The primary button. It shows a spinner until the promise settles; the signal aborts on unmount. Simulated when left out." },
        { name: "onLearnMore", type: "() => void", description: "The secondary button, such as opening the guide or release notes. Without it the press is simulated." },
        { name: "model", type: "{ name; mark? } | null", default: '{ name: "Lumen 4 Pro" }', description: "Credited in the footer with a neutral spark unless you pass a 14px mark. null removes the credit." },
        { name: "badge", type: "ReactNode | null", default: '"New"', description: "Small label beside the dots." },
        { name: "labels", type: "{ enable?; try?; learnMore? }", default: '"Turn on for {workspaceName}", "Try it", "Read the guide"', description: "Text for the switch and the two buttons." },
        { name: "className", type: "string", description: "Applied to the card, which fills its container up to 520px." },
      ],
    },
  ],
  handles: [
    "Drives the preview, the dot fill and autoplay from one clock, so they cannot drift; the clock sleeps when the card is off screen or the tab is hidden, and caps each frame at 64ms",
    "Treats each preview as a function of time, so pausing, looping and the reduced-motion poster frame need no timers",
    "Places all steps in the same grid cell, which holds the card at the height of its tallest step",
    "Saves the switch optimistically, with cancel on a second flip, rollback on failure and a polite announcement for each outcome",
    "Keeps one tab stop for the dots and moves it with the arrow keys, Home and End",
    "Stops autoplay as soon as the reader engages and never moves a step out from under a hovering mouse",
  ],
  states: [
    { state: "Step change", moves: "The old preview and copy fade out; the new ones fade in and rise 2px", timing: "100ms out, 160ms in" },
    { state: "Autoplay", moves: "The active dot fills from left to right with the loop, then the next step comes in", timing: "One loop, 6.4s by default" },
    { state: "Dot move", moves: "The wide pill slides to the chosen dot", timing: "240ms ease-out" },
    { state: "Saving", moves: "The switch has already moved; a light band runs across the note", timing: "Until the save settles" },
    { state: "Saved, cancelled or failed", moves: "The note swaps in place with a check, a plain line or an alert icon", timing: "180ms" },
    { state: "Reduced motion", moves: "No autoplay and no loops; each step shows its poster frame and changes in place", timing: "0ms" },
  ],
  worksWith: [
    { slug: "dialog", title: "Dialog", note: "Hosts the card for a one-time announcement; close it from onTry." },
    { slug: "onboarding-checklist", title: "Onboarding Checklist", note: "Takes over once the feature is on and there are tasks left to finish." },
    { slug: "ai-setup-wizard", title: "AI Setup Wizard", note: "Configures sources, model and guardrails when switching on is not enough." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a section named by the current step's title. Steps that are not showing stay in the layout but are hidden from assistive technology and made inert. The preview is decorative; the title, sentence and benefits say the same in text.",
        "Each dot is a button named with its position and title, marked aria-current on the active step. The switch is labelled by the text beside it. Saving, cancelling, saved, failed and simulated outcomes reach screen readers through a polite live region, and the note under the switch never relies on colour alone: success carries a check and errors an alert icon.",
      ],
    },
    {
      title: "Writing a tour",
      paragraphs: [
        "Three steps with three benefits each fit best; keep titles to one line and benefits short enough to stay on one line at 360px. Write a preview as a function of time that shows the same frame at 0 and at the end of the loop, and set posterTime to the moment that explains the feature best. Remember a dismissal yourself so the card shows only once.",
      ],
    },
  ],
  whenToUse: [
    "Right after an AI feature ships, inside the app: a short tour and one switch that enables it for everyone.",
    "Rollouts where only admins enable the feature but every member can try it.",
  ],
  whenNotToUse: [
    "Connecting data and choosing a model before the feature works: use [AI Setup Wizard](/docs/ai-setup-wizard).",
    "A list of setup tasks the user ticks off over days: use [Onboarding Checklist](/docs/onboarding-checklist).",
    "Pointing at real elements on the page one by one: use [Tour](/docs/tour).",
    "Long release notes: render them as a page.",
  ],
};

export default meta;
