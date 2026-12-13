import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "particle-hero",
  title: "Particle Hero",
  description: "A canvas particle scene for an AI hero. Loose tokens drift and gather into a line of answer text, then loosen again; or a team of agents, each a glowing core, passes calls as streams of particles. The pointer parts the particles and a click sends a pulse.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: [
    "The hero of an AI product page",
    "An empty state or a loading scene with some life",
    "A backdrop behind a headline, in a dark or light stage"
  ],
  examples: [
    {
      title: "Particle Hero",
      controls: [
        "Scene",
        "Answer Network",
        "Stage",
        "Dark Light Auto",
        "Speed",
        "1x1x",
        "1x",
        "Accent",
        "Pointer and click Paused"
      ],
      registry: [
        "particle-hero"
      ],
    },
    {
      title: "Network on a light stage",
      controls: [],
      registry: [
        "particle-hero"
      ],
    }
  ],
  registry: [
    "particle-hero"
  ],
  props: [
    {
      rows: [
        {
          name: "scene",
          type: "\"answer\" | \"network\"",
          default: "\"answer\"",
          description: "Answer: tokens gather into a line of text and loosen again. Network: agents as glowing cores with orbiting particles; a call is a stream of particles from caller to callee."
        },
        {
          name: "text",
          type: "string",
          default: "\"Three agents found the cause.\"",
          description: "The line the tokens gather into (answer scene). Under about 40 characters; it wraps to two lines if it must."
        },
        {
          name: "stage",
          type: "\"dark\" | \"light\" | \"auto\"",
          default: "\"dark\"",
          description: "Dark and light are fixed stages that ignore the page theme. Auto follows it."
        },
        {
          name: "accent",
          type: "string",
          default: "\"var(--su-accent, var(--primary))\"",
          description: "The colour of the formed text, the streaks and the pulse rings. A theme token, a CSS variable or any CSS colour. A colour too close to the stage is lifted until it reads."
        },
        {
          name: "count",
          type: "number",
          default: "by area",
          description: "Most particles to draw. It can only lower the built-in budget: area based, at most 1600 on desktop and 700 under 720px wide."
        },
        {
          name: "speed",
          type: "number",
          default: "1",
          description: "Playback speed."
        },
        {
          name: "interactive",
          type: "boolean",
          default: "true",
          description: "The pointer parts the particles and a click or tap sends a pulse."
        },
        {
          name: "paused / onPausedChange",
          type: "boolean / (paused: boolean) => void",
          description: "Stops the scene where it is. Controlled: pair them. Without `paused` the pause button holds the state."
        },
        {
          name: "pauseButton",
          type: "boolean",
          default: "true",
          description: "Show the pause button. The scene still pauses off screen, in a hidden tab and under reduced motion."
        },
        {
          name: "onFrameTime",
          type: "(ms: number) => void",
          description: "How long one frame took to step and draw, for measuring. Nothing is timed when it is absent."
        },
        {
          name: "onPulse",
          type: "({ x, y }) => void",
          description: "A click or tap sent a pulse, at this point in the scene's own px."
        },
        {
          name: "label",
          type: "string",
          description: "The accessible description of the canvas. The default describes the scene. An empty string marks it decorative (hidden from screen readers), for a backdrop."
        },
        {
          name: "className",
          type: "string",
          description: "On the root, a 16:9 box that fills its container. Give it your own aspect ratio or height."
        }
      ]
    }
  ],
  handles: [
    "Draws up to 1600 particles on one canvas, fewer on a phone, with a frame loop that runs only while the scene is on screen, in a visible tab and not paused.",
    "Answer scene: loose tokens drift on a slow flow field, gather into a line of text you give it, hold, then loosen again, in a seven second loop.",
    "Network scene: 5 to 9 agents at different sizes and depths, each a bright core with a soft halo and a few orbiting particles. A link shows only while a call is live, as a stream of particles from caller to callee that fades after it lands.",
    "Parts the particles around the pointer, and sends a pulse ring through them on a click or tap. In the network, a click also fires a call from the nearest agent.",
    "Has a pause button, and pauses by itself off screen and in a hidden tab. Under reduced motion it draws one still frame, with the text formed or a call half way.",
    "Matches the stage: a fixed dark or light stage, or the page theme. The accent is lifted until it reads on the stage."
  ],
  states: [
    {
      state: "Drift, gather, hold, release",
      moves: "Particles follow the flow field, then spring to the text, then loosen",
      timing: "Canvas frames (a spring, not a CSS transition); 7s loop"
    },
    {
      state: "Pointer moves over the scene",
      moves: "Particles near the cursor are pushed out of a 90px circle",
      timing: "Follows the frame loop"
    },
    {
      state: "Click or tap",
      moves: "A pulse ring spreads and shoves the particles it crosses",
      timing: "900ms"
    },
    {
      state: "Pause button, off screen, hidden tab",
      moves: "The last frame stays; playing carries on in place",
      timing: "none"
    },
    {
      state: "Pause button hover and focus",
      moves: "Colour and opacity change",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "One still frame, no loop, no pause button",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "node-field",
      title: "Node Field",
      note: "The quiet background version: drifting nodes that link when close."
    },
    {
      slug: "run-pulse",
      title: "Run Pulse",
      note: "The SVG take on the agent network, for a small card."
    },
    {
      slug: "hero",
      title: "Hero",
      note: "Put the scene in the hero's background slot behind the headline."
    },
    {
      slug: "agent-graph",
      title: "Agent Graph",
      note: "The product view of the same idea: a real run as a graph."
    }
  ],
  notes: [],
  whenToUse: [
    "The hero of an AI product page: tokens gathering into your headline's answer, or a team of agents passing calls.",
    "A backdrop for a launch page or a waitlist on a dark or light stage that moves only while it is on screen.",
    "An empty or loading state that should feel alive, where a still logo would not."
  ],
  whenNotToUse: [
    "A quiet drifting background behind real content: use [Node Field](/docs/node-field).",
    "A small agent graph for a card or a bento tile: use [Run Pulse](/docs/run-pulse).",
    "Showing a real run with timings and costs: use [Agent Graph](/docs/agent-graph)."
  ]
};

export default meta;
