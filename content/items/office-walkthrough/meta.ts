import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "office-walkthrough",
  title: "Office Walkthrough",
  description: "A tour of an Agent Office floor told by scroll. The floor pins, a camera holds on each room and pans to the next, and each room asks you to make one call: merge the duplicate, ship behind a flag, refund or credit, approve the refund at the desk. What you pick changes what the next rooms show. On phones and under reduced motion it shows the whole floor with the same choices in a list.",
  section: "Blocks",
  category: "Operations",
  usedFor: ["A team or ops landing", "The hero of an agent product", "A tour of a new workspace", "An onboarding walk through departments"],
  examples: [
    { title: "Office Walkthrough", controls: [], registry: ["office-walkthrough"] },
    { title: "Still", controls: [], registry: ["office-walkthrough"] },
  ],
  registry: ["office-walkthrough"],
  props: [
    {
      rows: [
        { name: "rooms", type: "OfficeRoom[]", default: "required", description: "The departments, as Agent Office takes them." },
        { name: "agents", type: "OfficeAgent[]", default: "required", description: "The agents at the start of the tour." },
        { name: "stops", type: "WalkStop[]", default: "required", description: "{ focus?, zoom?, title, text, agents?, choice?, when? } in order. focus is a room id or an agent id for the camera to frame." },
        { name: "stops[].choice", type: "{ prompt?, options: { id, label, result, agents? }[] }", description: "The one thing to do at this stop. A picked option's agents apply from here on." },
        { name: "stops[].when", type: "Record<optionId, { title?, text?, agents? }>", description: "What this stop says after an earlier pick; \"approved\" and \"denied\" are the desk's decisions." },
        { name: "onChoice", type: "(stop, option) => void", description: "The visitor picked an option." },
        { name: "onStop", type: "(stop) => void", description: "The stop in view changed (the last stop when the walk is not pinned), so the rooms already passed can show the pick in force." },
        { name: "events", type: "OfficeEvent[]", description: "What agents report, for their bubbles." },
        { name: "title", type: "ReactNode", description: "Heading above the stage." },
        { name: "description", type: "ReactNode", description: "One or two sentences under it." },
        { name: "onApprove", type: "(agent) => void", description: "A request at the desk was approved. A stop whose focused agent is blocked opens its request." },
        { name: "onDecline", type: "(agent) => void", description: "It was denied." },
        { name: "scrollLength", type: "number", default: "stops.length", description: "Extra scroll while pinned, in views." },
        { name: "root", type: "RefObject<HTMLElement>", default: "window", description: "A scroll container." },
        { name: "subscribe", type: "(onScroll) => () => void", description: "An outside scroll source." },
        { name: "viewHeight", type: "string", default: "\"100svh\"", description: "One view as a CSS length." },
        { name: "layout", type: "\"auto\" | \"still\"", default: "\"auto\"", description: "Pinned where it fits, or always the still floor." },
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "Passed to Agent Office." },
        { name: "labels", type: "Partial<OfficeWalkthroughLabels>", default: "English", description: "approved and denied, shown after a decision at the desk." },
        { name: "insetTop", type: "number", default: "0", description: "Px a sticky page header covers at the top of the stage. Each stop frames its agent and bubble below it." },
        { name: "top", type: "ReactNode", description: "Pinned across the top of the stage, under insetTop (unpinned, above the floor): the picks so far, a progress line. The camera frames each agent below it." },
        { name: "as", type: "\"h2\" | \"h3\"", default: "\"h2\"", description: "Heading level." },
      ],
    },
  ],
  handles: [
    "Pins an Agent Office floor and walks a camera over it with the scroll: it holds on each stop and pans to the next.",
    "Moves only the floor's wrapper (translate and scale); the floor is drawn once, and will-change is set only while the stage is pinned.",
    "Applies each stop's agent changes as the camera arrives, so the agents walk to their new place with the floor's own motion.",
    "Gives each room one thing to do: a choice of two or three options in the caption, or the request waiting at the desk as the real Approval Prompt (onApprove, onDecline).",
    "Carries every pick forward: the option's own agent changes apply, and later stops read it through when (a credit means Billing has nothing to sign; a no at the desk changes the follow up).",
    "Shows the whole floor and the stops as a list with the same choices on phones, short screens, under reduced motion and before JavaScript.",
  ],
  states: [
    { state: "First render", moves: "The whole floor and the list of stops with their choices", timing: "none" },
    { state: "Pinned (640px and wider, 600px tall)", moves: "The camera holds 40% of each stretch and pans the rest", timing: "follows the scroll, in-out" },
    { state: "Arrive at a stop", moves: "The caption swaps; the stop's agents change state and walk", timing: "SwapText 180ms; walks timed by distance" },
    { state: "Pick an option", moves: "The option fills, its result rises in, the agents it names change", timing: "180ms, ease out" },
    { state: "A request waits", moves: "The Approval Prompt rises in beside the caption", timing: "180ms, ease out" },
    { state: "Reduced motion", moves: "The whole floor and the list, no camera", timing: "0ms" },
  ],
  worksWith: [
    { slug: "agent-office", title: "Agent Office", note: "The floor the tour walks." },
    { slug: "approval-prompt", title: "Approval Prompt", note: "The request at the end of the tour." },
    { slug: "scroll-stage", title: "Scroll Stage", note: "The hook under the camera." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The caption is a polite live region: it says the stop once when the camera arrives, not on every frame.",
        "The floor keeps Agent Office's own names and summary; the camera only moves its picture.",
        "Each choice is a group of toggle buttons (aria-pressed) named by its prompt; the result follows in reading order.",
        "The request at the desk is the real Approval Prompt, reachable by Tab, with Approve and Deny.",
        "The still layout lists the stops in order, so the tour reads without scrolling.",
      ],
    },
  ],
  whenToUse: [
    "A team or ops landing that walks a visitor through the departments where agents work, ending on a request that needs a person.",
    "An onboarding tour of a new agent workspace, one room per step.",
  ],
  whenNotToUse: [
    "The live floor in an app, where people click agents and approve: use [Agent Office](/docs/agent-office).",
    "A replay of one run, call by call: use [Run Replay Stage](/docs/run-replay-stage).",
  ],
};

export default meta;
