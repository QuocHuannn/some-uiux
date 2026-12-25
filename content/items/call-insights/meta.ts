import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "call-insights",
  title: "Call Insights",
  description:
    "Everything a seller or their manager needs from a recorded call, on one card. A header names the call, the company, when it happened and how long it ran, with a deal-risk label. One bar splits talk time between speakers, your side first. The moments worth hearing again (pricing, a rival product, an objection) sit on a timeline of the call; picking one swaps in the quote with who said it and when, and a play button and waveform let you hear the clip and scrub through it. Below are a summary that streams in once and can be copied, and the agreed next steps with owners and dates. Ticking those steps off lowers the risk label unless you set the risk yourself.",
  section: "Blocks",
  category: "CRM",
  usedFor: ["The latest call on a deal page", "Coaching reviews of talk time and objections", "Customer research recaps with quotes", "Handoffs between sales and solutions engineers"],
  examples: [
    { title: "Call Insights", controls: [], registry: ["call-insights"] },
    { title: "Clips and risk", controls: ["Risk", "From next steps Fixed low Fixed high"], registry: ["call-insights", "segmented-control"] },
    { title: "Edge cases", controls: ["Case", "Long text, two speakers Nothing flagged yet"], registry: ["call-insights", "segmented-control"] },
  ],
  registry: ["call-insights"],
  props: [
    {
      rows: [
        { name: "call", type: "CallDetails", default: "the sample rollout call", description: "{ title, company, logo?, platform?, date, duration }. duration is in seconds; logo is a 20px mark and defaults to the company's initials." },
        { name: "speakers", type: "CallSpeaker[]", default: "one of ours, two of theirs", description: "Each is { id, name, title?, avatar?, side: \"ours\" | \"theirs\", talkTime }. talkTime can be seconds or any other unit: the card turns it into whole-number shares that total 100, with your side first." },
        { name: "moments", type: "CallMoment[]", default: "four sample moments", description: "Each is { id, kind: \"pricing\" | \"competitor\" | \"objection\", at, speaker, quote, length }, with at and length in seconds. A marker's place on the timeline is at divided by the call's duration." },
        { name: "summary", type: "string", default: "the sample summary", description: "Streams in the first time the card is on screen, over space reserved for the full text, and again whenever the text changes. An empty string shows a waiting message." },
        { name: "summaryModel", type: "string", default: '"Lumen 4 Pro"', description: "Credited beside the summary heading." },
        { name: "nextSteps", type: "CallNextStep[]", default: "three sample steps", description: "Each is { id, text, owner, due, done?, blocksDeal? }, where owner is one of the speaker ids. A step with blocksDeal: false is left out of the risk rule." },
        { name: "risk", type: '"low" | "medium" | "high"', description: "A fixed risk, for example from your own scoring. Left out, deriveRisk computes it from the open steps." },
        { name: "autoPlay", type: "boolean", default: "true", description: "While the card is visible, it selects each moment in turn and plays its clip. Pressing or typing inside the card ends this; reduced motion turns it off." },
        { name: "defaultMomentId", type: "string", default: "the earliest moment", description: "The moment selected first." },
        { name: "loadClip", type: "(moment, signal) => Promise<void>", description: "Resolve once the clip can play, for example after seeking your player to moment.at. Meanwhile the button spins and can cancel; if the promise rejects, its message appears with Retry. Picking a different moment aborts signal. Without it, loading is simulated and no audio plays." },
        { name: "onMomentChange", type: "(moment) => void", description: "Called whenever the selected moment changes, by pointer, keyboard or the tour." },
        { name: "onPlaybackChange", type: "(moment, { playing, position }) => void", description: "Keeps a real audio player in step: called on play, pause, seek and the end of a clip, and with playing false when the card leaves the screen or the tab is hidden. Without it playback is visual only." },
        { name: "onNextStepChange", type: "(step, done) => void", description: "Called when a step is ticked or unticked; save it here." },
        { name: "className", type: "string", description: "Applied to the card, which is fluid from 360px to 680px." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of call, speakers, moments, summary or nextSteps is given. Pass one, and what is missing is left out. Without call there is no clip playback, and lines without a named speaker leave the name out." },
      ],
    },
    {
      title: "deriveRisk(steps, done)",
      rows: [
        { name: "steps", type: "CallNextStep[]", description: "The next steps; any with blocksDeal: false are ignored." },
        { name: "done", type: "Record<string, boolean>", description: "Done state by step id. Returns high while more than two thirds of the counted steps are open, medium while any are, low once none are. Exported so a list of calls can show the same label." },
      ],
    },
  ],
  handles: [
    "Keeps the playback position in a ref and paints the played part of the waveform with one CSS variable per frame; React renders once per second for the time readout",
    "Runs playback, the tour and the summary only while the card is on screen and the tab is visible, with each frame capped at 64ms",
    "Stacks every quote in one grid cell and reserves the summary's full height, so nothing below moves when the content changes",
    "Treats the markers as a radio group with one tab stop and the waveform as a slider that seeks by second, by pointer or by drag",
    "Cancels a clip that is still loading when another moment is picked, and offers Retry when loading fails",
    "Announces playback, pauses, failures and next-step changes, including any change in risk",
  ],
  states: [
    { state: "Moment picked", moves: "The timeline fills up to the marker and the quote fades in from 2px below", timing: "240ms; 160ms" },
    { state: "New clip", moves: "Waveform bars stretch to the new clip's shape", timing: "240ms ease-out" },
    { state: "Playing", moves: "The dark part of the waveform follows the playhead", timing: "Every frame" },
    { state: "First view", moves: "The talk bar grows from the left; the summary shimmers, then streams in", timing: "600ms; 0.7s then 35ms per chunk" },
    { state: "Risk change", moves: "The label swaps icon and text inside a fixed width", timing: "180ms" },
    { state: "Reduced motion", moves: "No tour, reveal or streaming; playback still runs when asked for", timing: "0ms" },
  ],
  worksWith: [
    { slug: "transcript-viewer", title: "Transcript Viewer", note: "Opens the full transcript at a moment's timestamp." },
    { slug: "lead-scoring", title: "Lead Scoring", note: "Ranks the leads before the call; this card covers what happened on it." },
    { slug: "agent-health", title: "Agent Health", note: "Watches the account after the deal closes." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Assistive technology hears the card as a section titled with the company's name. The timeline markers form one radio group labelled Moments to replay; every marker says its kind, its time and who spoke, so nobody has to recognise an icon. The waveform is a slider whose value reads as the position out of the clip length. The talk-time bar is announced as one image that reads out each speaker with their percentage.",
        "Next to its icon, the risk label always spells out its level in words. The summary is marked busy while it streams and is only exposed once it is complete. A polite live region announces playback, pauses, loading failures and next-step changes, and says when clips are simulated.",
      ],
    },
    {
      title: "Feeding it",
      paragraphs: [
        "Take moments from your transcription or call-analysis pipeline and keep quotes under about twenty words so they stay on two lines. If your own model already scores deals, hand that result to risk; otherwise the label follows the open next steps.",
      ],
    },
  ],
  whenToUse: [
    "A deal page or call review that needs talk time, the moments that matter, a summary and next steps in one view.",
    "Coaching sessions where a manager jumps straight to pricing questions and objections.",
  ],
  whenNotToUse: [
    "Reading or following the whole conversation word by word: use [Transcript Viewer](/docs/transcript-viewer).",
    "An internal meeting with no customer or deal: a plain summary and action list is enough.",
    "Comparing many deals at once: use a table.",
  ],
};

export default meta;
