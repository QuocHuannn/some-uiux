import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "feature-flag-rollout",
  title: "Feature Flag Rollout",
  description:
    "A percentage and segment rollout per environment that reads back exactly who gets the flag (\"Staff + 10% of everyone else ≈ 18,500 of 182,000 people\") before it is saved. Production may not skip ramp steps or get ahead of the environment before it, and a pullback says how many people lose a feature they already have; each warning has a one-tap fix, and saving past warnings takes a second, explicit press.",
  section: "Blocks",
  category: "Safeguards",
  usedFor: [
    "Feature flag consoles and release tools",
    "Staged rollouts where production must follow staging",
    "Admin pages that turn a feature on for segments of customers",
  ],
  examples: [
    { title: "Feature Flag Rollout", controls: ["Save", "Succeeds Fails"], registry: ["feature-flag-rollout"] },
    { title: "Restored draft", controls: [], registry: ["feature-flag-rollout"] },
  ],
  registry: ["feature-flag-rollout"],
  props: [
    {
      title: "FeatureFlagRollout",
      rows: [
        { name: "environments", type: "RolloutEnvironment[]", default: "required", description: "In promotion order: id, name, users, production." },
        { name: "segments", type: "RolloutSegment[]", description: "id, label and users (one number, or per environment id). Segment members always get the flag." },
        { name: "value / defaultValue", type: "RolloutValue", description: "The saved rollout: `{ [envId]: { percent, segments } }`. A new value from the parent becomes the draft." },
        { name: "defaultDraft", type: "RolloutValue", description: "An unsaved edit to start from, such as a draft restored from a link." },
        { name: "onSave / onDraftChange", type: "(value) => unknown / (draft) => void", description: "Save gets the draft; a promise shows Saving…, a rejection keeps the draft and says so." },
        { name: "steps", type: "number[]", default: "[1, 5, 10, 25, 50, 100]", description: "Production ramp steps, shown as ticks. Raising past the next one is a warning." },
        { name: "announce / messages", type: "boolean / Partial<RolloutMessages>", default: "true / -", description: "Speak new warnings and the save result; every string." },
      ],
    },
    {
      title: "Pure helpers",
      rows: [
        { name: "checkRollout / rolloutReach / sameRollout / stateOf", type: "functions", description: "The warnings for a saved and a draft value; reach as a range; equality that ignores segment order; a defensive read of one environment." },
      ],
    },
  ],
  handles: [
    "Reads back who gets the flag in words and people, per environment, as you drag. When chosen segments may overlap the count is a range, never a sum that overstates it.",
    "A bar shows who keeps the flag, who newly gets it (amber) and who certainly loses it (striped red), with chips for both counts.",
    "Warns when production jumps past its next ramp step, when an environment gets ahead of the one before it, and when a lower percentage or a dropped segment takes the feature from people who have it. Each fixable warning has a one-tap fix that hands focus to the slider.",
    "With warnings, Save says how many and the first press arms it (\"Save anyway\"); only a second press saves, and any edit disarms.",
    "Save stays focusable when there is nothing to save, so focus never drops after Discard or a save; a failed save keeps the draft.",
    "Bad input is clamped: percentages outside 0–100 or not numbers, unknown environment ids and prototype keys in the value.",
  ],
  states: [
    { state: "Dragging", moves: "The reach bar segments resize", timing: "200ms" },
    { state: "Saving", moves: "Save shows a spinner and a sweeping band", timing: "until the promise settles" },
    { state: "Saved", moves: "Save reads Saved, then returns", timing: "2s" },
    { state: "Reduced motion", moves: "Bars jump, no sweep", timing: "0ms" },
  ],
  worksWith: [
    { slug: "release-readiness", title: "Release Readiness", note: "Checks and sign-offs before the ramp." },
    { slug: "infra-plan-readback", title: "Infra Plan Readback", note: "The same read-back-first idea for infrastructure." },
  ],
  notes: [
    {
      title: "Counts are estimates",
      paragraphs: [
        "Reach comes from the segment and environment sizes you pass. Flag services hash people into the percentage, so the real number varies a little; the readback says \"≈\". The service decides real exposure: keep its own guard rails on.",
      ],
    },
  ],
  whenToUse: ["Changing who gets a feature, especially in production."],
  whenNotToUse: ["A simple on/off setting: use a [Switch](/docs/switch)."],
};

export default meta;
