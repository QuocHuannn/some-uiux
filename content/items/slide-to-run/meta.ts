import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "slide-to-run",
  title: "Slide to Run",
  description: "A deliberate commit for an agent run that is costly to undo. Slide the thumb to the end, or hold; solid ink follows right behind the thumb and inverts the words in the same frame, it gives like a rubber band past the ends, an early release throws back with one restrained overshoot, and status drives working, done and error from outside.",
  section: "Blocks",
  category: "Agents",
  usedFor: [
    "Commit a costly agent run",
    "Touch-first approvals",
    "Bulk sends and deploys",
    "Payments an agent prepared"
  ],
  examples: [
    {
      title: "Slide to Run",
      controls: [
        "Style",
        "Ink Soft",
        "Mode",
        "Slide Hold",
        "Tone",
        "Primary Danger",
        "Backend refuses",
        "Reset"
      ],
      registry: [
        "slide-to-run"
      ],
    },
    {
      title: "States",
      controls: [],
      registry: [
        "slide-to-run"
      ],
    }
  ],
  registry: [
    "slide-to-run"
  ],
  props: [
    {
      rows: [
        { name: "childrenrequired", type: "ReactNode", default: "required", description: "The words on the track, e.g. Slide to send 1,240 emails. Also the thumb's accessible name when it is a string." },
        { name: "onRun", type: "() => unknown", default: "-", description: "Runs once the slide or hold commits. Return false or a reason string to refuse; throwing refuses too. The thumb waits at the end while a promise runs. Optional when status drives the states." },
        { name: "variant", type: "\"ink\" | \"soft\"", default: "\"ink\"", description: "Solid high-contrast ink that inverts the words in the same frame as the thumb, or the softer translucent accent tint." },
        { name: "status", type: "\"idle\" | \"working\" | \"done\" | \"error\"", default: "-", description: "Controlled status. Going from working, done or error back to idle glides the thumb home; error shakes the track once." },
        { name: "labels", type: "{ working?, done?, error? }", default: "-", description: "Track labels per state; fall back to busyLabel, doneLabel and the default error copy." },
        { name: "threshold", type: "number", default: "0.86", description: "Track fraction (0 to 1) needed to commit without a forward flick." },
        { name: "mode", type: "\"slide\" | \"hold\"", default: "\"slide\"", description: "Drag the thumb, or press and hold anywhere on the track while the thumb moves with the clock." },
        { name: "holdMs", type: "number", default: "1200", description: "How long a hold takes (the hold mode, and Space or Enter always)." },
        { name: "doneLabel / busyLabel", type: "ReactNode", default: "\"Ran\" / \"Running...\"", description: "The track once it ran, and while onRun works." },
        { name: "tone", type: "\"primary\" | \"danger\"", default: "\"primary\"", description: "High-contrast ink (calm emerald once done), or red for something destructive." },
        { name: "releaseLabel", type: "ReactNode", default: "\"Release to run\"", description: "Takes the label's place once the gesture crosses the threshold, so the track reads ready to release." },
        { name: "hint", type: "ReactNode | false", default: "the slide or hold how-to", description: "The helper line under the track and the thumb's description. false omits it in compact cards; a refusal still shows its reason there." },
        { name: "onPhaseChange", type: "(phase) => void", default: "-", description: "Called when the phase changes: idle, busy, done or refused." },
        { name: "Release", type: "-", description: "Commits past the threshold (0.86), or past half of the track with a forward flick (over 600px a second, or projected past the threshold). A move under 6px is a tap and flashes the hint. The speed reads only the last 80ms and caps at 3000px a second." },
        { name: "Motion", type: "-", description: "1:1 under the hand with the ink clipped in the same frame; past the ends the thumb stretches toward the pull, 7px at most (k·tanh); an early release throws home with the hand's speed and one restrained overshoot; commits and resets ride the glide spring; the check pops. Reduced motion lands at once with no overshoot." }
      ]
    }
  ],
  handles: [
    "Clips a solid high-contrast ink layer in the same frame as the thumb, so the words invert cleanly at the ink's edge; variant=\"soft\" keeps a translucent tint.",
    "Follows the hand 1:1 and, past either end, stretches the thumb a few px toward the pull inside the track instead of a hard stop.",
    "Decides at release: past the threshold (0.86), or past half of the track with a forward flick, commits; a move under 6px is a tap.",
    "Reads the hand's speed from its last 80ms only and throws an early release home with that speed and one restrained overshoot.",
    "Takes a controlled status (idle, working, done, error), custom labels, hint={false}, right-to-left tracks, a Space or Enter hold and End to confirm at once.",
    "Refuses on false or a reason string: one shake, the reason under the track, and the thumb glides home."
  ],
  states: [
    { state: "First render", moves: "Nothing", timing: "none" },
    { state: "Dragging", moves: "The thumb follows 1:1, stretches with speed, and the ink inversion is clipped on the same frame", timing: "none fixed: 1:1 with the hand" },
    { state: "Let go short", moves: "The thumb throws home with the hand's speed and one restrained overshoot", timing: "none fixed: a spring that settles" },
    { state: "Ran", moves: "The ink fills the track in the done tone and the check pops", timing: "420ms, ease out" },
    { state: "Error / Refused", moves: "One shake of the track and the thumb home", timing: "280ms, ease out" },
    { state: "Controlled reset", moves: "Status back to idle glides the thumb home", timing: "none fixed: a spring (glide) that settles" },
    { state: "Reduced motion", moves: "Lands where the release or status decided, at once, no overshoot", timing: "0ms" }
  ],
  worksWith: [
    {
      slug: "hold-button",
      title: "Hold Button",
      note: "A press and hold for a destructive button in a form; its timing rules drive the hold here."
    },
    {
      slug: "approval-prompt",
      title: "Approval Prompt",
      note: "Approving one tool call with its arguments."
    }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
    "The thumb has role=\"slider\" with aria-valuemin, aria-valuemax, aria-valuenow (0 to 100) and an aria-valuetext for working, done and error.",
    "Hold Space or Enter to commit over holdMs (letting go early or leaving returns it home), or press End in the slide mode to confirm at once.",
    "The hint under the track is wired through aria-describedby (left out with hint={false}); a refusal replaces it with the reason.",
    "Follows dir=\"rtl\": the pointer delta, the thumb's travel, the arrow and the ink all run from the right."
      ]
    }
  ],
  whenToUse: [
    "Committing an agent run that is costly to undo (a bulk send, a deploy, a payment) with a gesture that cannot happen by accident.",
    "Touch-first approvals where a hold or a slide reads better than a confirm dialog."
  ],
  whenNotToUse: [
    "A destructive button in a form or a settings page: use [Hold Button](/docs/hold-button).",
    "Approving a single tool call with its arguments: use [Approval Prompt](/docs/approval-prompt)."
  ]
};

export default meta;
