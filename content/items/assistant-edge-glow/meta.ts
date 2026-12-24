import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "assistant-edge-glow",
  title: "Assistant Edge Glow",
  description:
    "The light that says an assistant is working: luminous colour trails run along the edge of a prompt box, a panel or the whole screen and merge into a glowing contour. Idle shows nothing; thinking is a slow, pulsing trail; speaking is faster and brighter; done settles into a soft contour in the success colour and fades. States blend into each other, and a polite live region says what is happening.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["Prompt box while a reply is generated", "Assistant side panel", "Voice or full-screen assistant mode", "Agent run cards"],
  examples: [
    {
      title: "Prompt box",
      controls: ["State", "Idle Thinking Speaking Done"],
      registry: ["assistant-edge-glow", "chat-composer"],
    },
    {
      title: "Assistant panel",
      controls: [],
      registry: ["assistant-edge-glow"],
    },
  ],
  registry: ["assistant-edge-glow", "shader-canvas"],
  props: [
    {
      rows: [
        { name: "state", type: "\"idle\" | \"thinking\" | \"speaking\" | \"done\"", default: "\"idle\"", description: "What the assistant is doing. idle hides the light (and frees the canvas); done shows a soft contour for doneHold ms, then fades." },
        { name: "placement", type: "\"outside\" | \"inside\"", default: "\"outside\"", description: "outside: the light spills around the box, behind it (a prompt box, a card). inside: it stays within the edges, above the content (a panel, the whole screen)." },
        { name: "spread", type: "number", default: "22", description: "How far the light reaches from the edge, in px." },
        { name: "radius", type: "number", description: "Corner radius of the edge in px. Default: read from the wrapped element's border radius, and again when it resizes." },
        { name: "colors", type: "{ thinking?, speaking?, done?: string[] }", default: "thinking brand chart-3 · speaking brand chart-5 chart-4 · done chart-3", description: "Up to 5 colours per state: theme tokens, CSS variables or CSS colours. They follow the theme. Brand is --su-brand, or chart-1 when the theme does not set it." },
        { name: "labels", type: "Partial<Record<state, string>>", default: "\"Assistant is thinking\", \"Assistant is responding\", \"Response complete\"", description: "What screen readers hear for each state (\"\" says nothing)." },
        { name: "doneHold", type: "number", default: "1200", description: "Milliseconds the done contour stays before it fades." },
        { name: "children / className / style", type: "-", description: "The box the light runs around; the wrapper takes its size from it." },
      ],
    },
  ],
  handles: [
    "Eases speed, brightness, pulse, halo, trail length and every colour toward the new state's targets on each frame, so thinking flows into speaking and speaking into done without a jump.",
    "Aligns the middle of the light with the wrapped box's rounded edge at any size, reading the corner radius from the box.",
    "Mounts the WebGL canvas only while the light shows and unmounts it after the fade-out, so an idle prompt box holds no GPU context.",
    "Announces each state in a polite live region; idle is silent.",
    "Under reduced motion draws a still, full soft contour in the state's colours: the state reads from colour and the announcement, with no moving light.",
    "Without WebGL2, draws the contour as a CSS ring and glow in the state's first colour.",
  ],
  states: [
    { state: "Idle", moves: "Nothing; the canvas is not mounted", timing: "fades out over 500ms" },
    { state: "Thinking", moves: "Three trails circle slowly with a double heartbeat pulse", timing: "about 0.55× speed" },
    { state: "Speaking", moves: "Longer, brighter trails circle faster, with a smoky halo", timing: "about 1.5× speed" },
    { state: "Done", moves: "A soft full contour in the success colour, then a fade", timing: "1.2 s hold, 500ms fade" },
    { state: "Between states", moves: "Colours and motion blend", timing: "about 0.3 s ease" },
    { state: "Reduced motion", moves: "A still contour in the state's colours", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chat-composer", title: "Chat Composer", note: "Wrap it and drive state from the request: thinking on send, speaking on the first token, done at the end." },
    { slug: "shader-canvas", title: "Shader Canvas", note: "The WebGL mount underneath." },
    { slug: "border-trail", title: "Border Trail", note: "A single CSS light on a border, for quieter progress." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The light is decoration (aria-hidden, pointer events off) and never carries meaning alone: each state is announced in a polite live region, and your UI should still show its own busy state (a Stop button, a spinner, streaming text).",
        "The pulse stays below three flashes per second and the light never covers the content in the outside placement.",
      ],
    },
  ],
  whenToUse: [
    "A prompt box, an assistant panel or a full-screen assistant mode that works for more than a second.",
    "To tell thinking from speaking at a glance, before any text appears.",
  ],
  whenNotToUse: [
    "Many boxes at once (a list of runs): one canvas each is too many; use a status badge.",
    "Short operations under half a second: the light would only flicker.",
  ],
};

export default meta;
