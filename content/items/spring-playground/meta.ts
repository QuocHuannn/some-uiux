import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "spring-playground",
  title: "Spring Playground",
  description:
    "Tune a spring by stiffness, damping and mass, or start from a preset, and watch it swing next to an ease-out of the same length. A graph shows position over time, three numbers say how it behaves (damping ratio, overshoot, settle time), and the spring comes out as a CSS linear() easing to copy. The preview runs the physics itself, so Flip in mid-swing turns it around with the speed it had. Pauses offscreen; still with reduced motion.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Choosing the motion of a panel, a sheet or a toast before it ships",
    "A motion settings page in a design tool or a theme editor",
    "Teaching what stiffness, damping and mass do",
    "Turning a spring into CSS for places without JavaScript",
  ],
  examples: [
    { title: "Spring Playground", controls: ["Ease-out row", "Show Hide", "Graph", "Show Hide"], registry: ["spring-playground"] },
    { title: "A spring as a CSS transition", controls: ["Spring", "Balanced Snappy Bouncy No bounce"], registry: ["spring-playground"] },
  ],
  registry: ["spring-playground"],
  props: [
    {
      title: "SpringPlayground",
      rows: [
        { name: "value / defaultValue / onValueChange", type: "SpringConfig", default: "DEFAULT_SPRING", description: "{ stiffness, damping, mass }. Held to SPRING_LIMITS: stiffness 20 to 1000, damping 1 to 80, mass 0.1 to 5." },
        { name: "presets", type: "SpringPreset[]", default: "SPRING_PRESETS", description: "{ id, label, config } as toggles over the sliders; the one that matches is pressed. An empty list hides them." },
        { name: "compare", type: "boolean", default: "true", description: "A second dot runs the kit's ease-out over the same time, and its curve is drawn dashed on the graph." },
        { name: "autoPlay", type: "boolean", default: "true", description: "Swing back and forth with a 700ms hold at each end until Pause." },
        { name: "graph / code", type: "boolean", default: "true", description: "Position over time, and the CSS block with a copy button." },
        { name: "title", type: "ReactNode", default: '"Spring"', description: "Heading of the card." },
      ],
    },
    {
      title: "Helpers",
      rows: [
        { name: "springResponse(config)", type: "SpringResponse", description: "The motion from 0 to 1 at rest: samples every 4ms, settleMs (null past 10 s), overshoot, min, max and the damping ratio." },
        { name: "springEasing(config)", type: "{ duration, easing }", description: "A CSS linear() easing and its duration in ms, simplified to within 0.2% of the travel. Use them together in a transition or an animation." },
        { name: "stepSpring(state, target, config, seconds)", type: "SpringState", description: "Advances { x, v } in 1ms steps, for your own frame loop. atRest(state, target) says when to stop." },
        { name: "dampingRatio / springFeel", type: "functions", description: "damping / (2 √(stiffness × mass)), and the words for it: underdamped, critically damped, overdamped." },
      ],
    },
  ],
  handles: [
    "Drives the preview with the same 1ms physics steps as the graph and the numbers, in one requestAnimationFrame loop that stops when the spring is at rest.",
    "Keeps the speed when Flip interrupts a swing, so pressing it quickly shows what a spring does that a CSS transition cannot.",
    "Applies slider changes to a swing already in progress.",
    "Samples the response into a CSS linear() easing, dropping the points a straight line already draws, with a duration rounded to 10ms.",
    "Stops the loop offscreen, in a hidden tab and on Pause; with reduced motion both dots rest at the end and Flip jumps.",
    "Clips a very loose spring that swings past the card, so it never scrolls the page.",
  ],
  states: [
    { state: "Swinging", moves: "Spring dot by physics, ease dot by the kit's ease-out over the settle time", timing: "Until at rest, then a 700ms hold" },
    { state: "Flip mid-swing", moves: "Turns back with its current speed", timing: "Instant" },
    { state: "Paused", moves: "The current swing ends, no next one", timing: "Until Play" },
    { state: "Over 10 s to settle", moves: "Reported as over 10 s; a note says the CSS runs 10 s and jumps to the target; the CSS block scrolls inside", timing: "10 s" },
    { state: "Reduced motion", moves: "Dots rest at the end, no Pause button", timing: "0ms" },
  ],
  worksWith: [
    { slug: "easing-curves", title: "Easing Curves", note: "The same idea for a cubic-bezier easing, with handles." },
    { slug: "slider", title: "Slider", note: "The control for each of the three numbers." },
    { slug: "code-block", title: "Code Block", note: "Shows the CSS with a copy button." },
  ],
  notes: [
    {
      title: "Motion and accessibility",
      paragraphs: [
        "The moving dots are decoration and hidden from screen readers; the same information is in the numbers (a description list), the graph's text alternative and the CSS. Every control is a kit control: toggles for presets, sliders with arrows, Page Up and Page Down, Home and End, and buttons for Pause and Flip.",
        "The loop is the only continuous motion and it can be paused. It moves transforms only and does nothing while the card is offscreen or the tab is hidden.",
      ],
    },
  ],
  whenToUse: [
    "Someone is choosing motion and needs to see and compare it, not read numbers.",
    "You want a spring as CSS for a transition, with the duration that goes with it.",
  ],
  whenNotToUse: [
    "Picking a cubic-bezier easing: use [Easing Curves](/docs/easing-curves).",
    "Animating your own interface: use the CSS it gives you, or the kit's motion tokens, not the playground.",
  ],
};

export default meta;
