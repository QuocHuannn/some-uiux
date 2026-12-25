import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "release-readiness",
  title: "Release Readiness",
  description:
    "The gate in front of a staged rollout. Machine checks such as evals and budgets report their own status and can be run again when they fail; people tick their sign-offs. A segmented meter shows every required check, and the rollout button stays locked, naming what is still in the way, until they all clear. Each press then widens the rollout one stage, from a small share of users to everyone, and the gate applies again if a check slips back.",
  section: "Blocks",
  category: "Workspace",
  usedFor: ["Shipping a model, prompt or app version to a share of users first", "A release checklist where some checks run themselves and some need a person", "Showing why a launch is blocked, in one sentence"],
  examples: [
    { title: "Release Readiness", controls: ["Demo", "Start over"], registry: ["release-readiness", "button"] },
    { title: "Your pipeline", controls: ["Next run", "Passes Fails", "Next rollout", "Starts Fails"], registry: ["release-readiness", "segmented-control"] },
  ],
  registry: ["release-readiness"],
  props: [
    {
      rows: [
        { name: "checks", type: "ReadinessCheck[]", default: "a summary model rollout", description: "Machine checks are { id, kind: \"auto\", title, detail?, status: \"queued\" | \"running\" | \"passed\" | \"failed\", progress?, required? }; sign-offs are { id, kind: \"sign-off\", title, detail?, done, owner?: { name, avatar? }, required? }. required defaults to true; an optional check shows a tag and never blocks. The array seeds the card." },
        { name: "title / description", type: "string", default: '"Summary model v3" / one line', description: "What ships and when." },
        { name: "stages / live", type: "number[] / number", default: "[5, 25, 100] / 0", description: "Rollout stages in percent and the one already live (0 before the first). 100 reads as Everyone." },
        { name: "onRunCheck", type: "(check, signal) => Promise<{ detail? } | void>", description: "Runs a machine check from Run again, and once on mount for checks that arrive as running. Resolve to pass, with a new detail line if you have one; reject with an Error to fail with its message as the detail. Without it only the sample checks run, simulated; yours show the state you pass." },
        { name: "onSignOff", type: "(id, done) => void", description: "A sign-off was ticked or cleared." },
        { name: "onRelease", type: "(stage, signal) => Promise<void>", description: "Starts or widens the rollout to stage (percent). A rejected Error is shown under the stages with Try again on the same button. Simulated without it, and the announcement says nothing was deployed." },
        { name: "onChecksChange", type: "(checks) => void", description: "Every change to the checks after it lands, to persist them." },
        { name: "blockers / isCleared", type: "functions", description: "The gate's rule, exported for your server: the required checks that are not passed or signed off." },
      ],
    },
  ],
  handles: [
    "One meter segment per required check: filled green when clear, red when failed, a growing indigo bar while running, empty while waiting",
    "The line under the stages always says what happens next: which checks block (\"Clear 2 checks first: cost per summary and support replies updated.\"), that everything is clear, or that the current stage can be widened",
    "Run again keeps its place while the check runs and hands focus to the check's title when it passes, so focus never falls to the page",
    "The rollout button reads Roll out, Rolling out, Widen, Try again and Released to everyone on one element; a second press inside 600ms of a change is ignored",
    "A check that slips back after the first stage locks the next one again",
    "Long titles and details wrap; owner names collapse to the avatar on narrow cards",
  ],
  states: [
    { state: "Running", moves: "Spinner, a thin progress line and a growing meter segment", timing: "frame loop, paused off screen" },
    { state: "Passed / Failed", moves: "The check icon draws in or shakes, the detail settles into its new text", timing: "180ms / 280ms" },
    { state: "Gated", moves: "Button dimmed (still focusable); pressing it speaks the blockers", timing: "instant" },
    { state: "Rolling out", moves: "Button spins with a shimmer; the stage chip turns green when it lands", timing: "until the promise settles" },
    { state: "Rollout failed", moves: "Message in red under the stages, Try again on the button", timing: "instant" },
    { state: "Reduced motion", moves: "No meter growth, draws or shakes; running checks still advance and every state remains", timing: "0ms" },
  ],
  worksWith: [
    { slug: "eval-run", title: "Eval Run", note: "The suite behind an eval check, opened from its row." },
    { slug: "onboarding-checklist", title: "Onboarding Checklist", note: "The same shape for a person's first-run setup steps." },
    { slug: "approval-prompt", title: "Approval Prompt", note: "A single yes or no before an agent acts." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a section named by its title. Sign-offs are real checkboxes with their detail as the description. Machine checks pair an icon with a status word (Queued, Running with a percentage, Passed, Failed), so colour is never the only cue; the meter repeats the count in text above it.",
        "The rollout button stays focusable when locked (aria-disabled) and is described by the line under the stages, so a screen reader hears why before pressing. Pressing it while locked speaks the blockers.",
        "A polite region speaks what the reader does: sign-offs with the checks left, runs started again and their result, and rollouts with a note when nothing was deployed. Progress of runs the reader did not start stays quiet; rollout errors use an alert.",
      ],
    },
  ],
  whenToUse: ["Several conditions, some automatic and some human, must hold before one rollout action.", "A rollout that widens in stages with the same gate each time."],
  whenNotToUse: [
    "A new user's setup steps: use [Onboarding Checklist](/docs/onboarding-checklist).",
    "One approval before an agent runs a tool: use [Approval Prompt](/docs/approval-prompt).",
    "Following one deploy as it runs: use [Deploy Run](/docs/deploy-run).",
  ],
};

export default meta;
