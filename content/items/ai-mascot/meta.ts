import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ai-mascot",
  title: "AI Mascot",
  description:
    "A small character that tells people what the assistant is up to. Pick a potted sprout, an owl or a pixel slime; each one waits, listens, thinks, writes, finishes and gets stuck in its own way, and every change of state flows out of the pose it is in. Drawn in SVG from theme tokens, readable from a 24px message header to an empty state.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: ["The name row of an assistant's reply while it thinks and streams", "An empty state or a composer that should feel friendly", "A corner of an image or document canvas while a job runs"],
  examples: [
    {
      title: "AI Mascot",
      controls: ["Character", "Sprout Owl Pixel", "State", "Idle Listening Thinking Writing Done Error", "Tone", "Color Accent Neutral", "Play a run Follow pointer Pause"],
      registry: ["ai-mascot", "button", "segmented-control"],
    },
    { title: "In a reply", controls: ["Character", "Sprout Owl Pixel", "Drop the connection"], registry: ["ai-mascot", "button", "segmented-control"] },
  ],
  registry: ["ai-mascot"],
  props: [
    {
      rows: [
        { name: "character", type: "\"sprout\" | \"owl\" | \"pixel\"", default: "\"sprout\"", description: "sprout: a clay pot with a face and two leaves. owl: tufts, a pale face disc and wings. pixel: a slime on a 16 by 16 grid that moves in whole cells." },
        {
          name: "status",
          type: "\"idle\" | \"listening\" | \"thinking\" | \"writing\" | \"done\" | \"error\"",
          default: "\"idle\"",
          description: "Follow the run: listening while the mic is on, thinking until text starts to arrive, writing while it streams, then done, or error when it failed. Every state has its own face and mark, so a single still frame still tells them apart.",
        },
        { name: "size", type: "number", default: "96", description: "Width and height in px. Below 48 the sprout and the owl crop closer and enlarge their eyes; the pixel slime rounds to a multiple of 16 px, 32 at the least, so its cells stay whole." },
        { name: "tone", type: "\"color\" | \"accent\" | \"neutral\"", default: "\"color\"", description: "color: the character's own colours from the chart tokens. accent: the theme primary with primary-foreground details. neutral: a muted body with a hairline, for quiet surfaces." },
        { name: "color", type: "string", description: "Any CSS colour for the body; the face and the lighter parts are mixed from it. Wins over tone." },
        { name: "followPointer", type: "boolean", default: "false", description: "Sprout and owl look toward a mouse or pen anywhere on the page while idle or listening, and go back to glancing around 2.5 s after it stops. Touch is ignored." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the frame on screen. A status change while paused shows the new still pose." },
        { name: "label", type: "string", default: "\"Assistant\"", description: "The assistant's name. The image is named \"<label>, <status>\", for example \"Juniper, writing\"." },
        { name: "announce", type: "boolean", default: "false", description: "Speaks each new status to screen readers without interrupting. One mascot per view at most, and none when a visible status line beside it already speaks." },
        { name: "decorative", type: "boolean", default: "false", description: "Hides the mascot from screen readers, for a header where the assistant's name and a visible status line already sit beside it. announce is ignored." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root. Restyle through --su-mascot-body, --su-mascot-face, --su-mascot-soft, --su-mascot-leaf, --su-mascot-mark and --su-mascot-line." },
      ],
    },
  ],
  handles: [
    "Six states that read without motion: wide eyes, eyes up with the leaves turning or one eye narrowed, eyes on a line being written, happy arcs with a flower or a hoot, a frown with drooping leaves or tufts",
    "A change of state blends every value from the frame on screen over 360 ms; the pixel slime closes its eyes for two steps before it switches",
    "Loops are sines of a running clock, so they never restart; blinks and glances come at uneven moments from a seeded sequence, not Math.random",
    "No React render per frame: each mascot's requestAnimationFrame sets its SVG attributes itself, and halts offscreen, in a background tab and while paused, with its clock halted too",
    "A fixed square that never resizes its row, crisp at any pixel ratio",
  ],
  states: [
    { state: "Idle", moves: "Breathes, sways, blinks and glances (or follows the pointer)", timing: "3.4 s breath, blinks every 2.1–4.9 s" },
    { state: "Listening", moves: "Leans in with bigger eyes; leaves or tufts perk up and tremble with a voice-like level", timing: "continuous" },
    { state: "Thinking", moves: "Rises a little and looks up; the sprout's leaves turn like a rotor, the owl turns its head with one eye narrowed", timing: "1.05 s turn, 2.6 s head turn" },
    { state: "Writing", moves: "A line draws itself along the ground, holds and is wiped; the eyes follow its end", timing: "2.6 s cycle" },
    { state: "Done", moves: "One hop; happy eyes, the sprout opens a flower, the owl flaps twice and hoots", timing: "0.5 s hop, 0.42 s bloom" },
    { state: "Error", moves: "One decaying shake, worried brows, leaves or tufts droop", timing: "about 1 s" },
    { state: "Reduced motion", moves: "A still pose per state, switched in place", timing: "none" },
  ],
  worksWith: [
    { slug: "agent-loader", title: "Agent Loader", note: "The words next to the mascot: what it is doing and for how long." },
    { slug: "agent-avatar", title: "Agent Avatar", note: "A larger glass face for voice calls, driven by the voice level." },
    { slug: "empty-states", title: "Empty States", note: "Whole scenes for an empty list." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The mascot is an image named by label and status (\"Juniper, thinking\"), and the name follows every change. It takes no focus: put Stop or Retry next to it as real buttons.",
        "announce speaks new statuses politely. Keep it to one mascot, or skip it when a visible status line nearby already speaks. When the name and that line sit right beside it, as in the In a reply example, set decorative so the status is not read twice.",
        "Pointer following never reacts to touch and is off with reduced motion.",
      ],
    },
  ],
  whenToUse: [
    "An assistant that should feel friendly while it works: a reply header, a composer, a canvas corner or an empty state.",
    "Status that has to read at 24 to 32 px next to a name, where a spinner says too little.",
  ],
  whenNotToUse: [
    "The run's steps, tools and timing are what matters: use [Agent Loader](/docs/agent-loader) or a run timeline.",
    "You know how far along the job is: show that number with a progress bar.",
    "A voice call with a live level: use [Agent Avatar](/docs/agent-avatar).",
  ],
};

export default meta;
