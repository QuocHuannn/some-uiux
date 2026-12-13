import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "voice-dots",
  title: "Voice Dots",
  description: "A strip of tiny dots that shows what a voice agent is doing: a wave while it listens, a scan while it thinks, a pulse while it speaks and a ripple when it is done, rising with the voice and leaning toward the pointer.",
  section: "Blocks",
  category: "Voice",
  usedFor: ["Voice mode", "Dictation", "Voice agents", "Call screens", "Audio levels"],
  examples: [{ title: "Voice Dots", controls: ["State", "Idle Listening Thinking Speaking Done", "Colours", "Accent Gradient Sea", "Rows", "4 6 8"], registry: ["voice-dots"] }],
  registry: ["voice-dots"],
  props: [
    {
      rows: [
        { name: "state / level", type: "\"idle\" | \"listening\" | \"thinking\" | \"speaking\" | \"done\" / number", default: "\"idle\" / 0", description: "What the agent is doing: each state has its own shape, and a change blends over 420ms. level is the voice loudness 0 to 1 from your app (useMicLevel(stream) while listening, the reply's output level while speaking) and scales how far the dots rise." },
        { name: "rows / dotSize / gap", type: "number / number / number", default: "4 / 3 / 3", description: "Rows of dots, the dot diameter and the space between dots, in px. Columns fill the width, centred; the strip is rows × (dotSize + gap) − gap high." },
        { name: "colors / tint / fade", type: "\"accent\" | \"gradient\" | string[] / number / number", default: "\"accent\" / 24 / 0", description: "The theme accent (--su-accent), a quiet blue to rose to amber spread, or your own colours left to right (any CSS colour, tokens included). tint: with several colours, a soft wash rising this many px into the surface above (0 turns it off; keep it behind your content). fade: fades both ends over this many px." },
        { name: "cycle / cycleMs", type: "string[] / number", default: "- / 3000", description: "Colours the whole strip moves through over time, one at a time: each holds for cycleMs, then blends into the next over about 600ms. Replaces colors while set. Reduced motion keeps the first colour." },
        { name: "pointer / pointerReach / ref", type: "boolean / number / Ref<{ pulse(clientX?) }>", default: "true / 1.5 / -", description: "The column under the pointer is sucked up to the top row, like a magnet, while the pointer is over the closest [data-voice-dots-host] ancestor, else the parent; pointerReach is how many columns each side it reaches. ref.pulse(clientX) sends a quick spike and ripple from that x (from a click event), or from the centre; Voice Bar fires it from any button you press." },
        { name: "paused / className / style", type: "boolean / string / CSSProperties", default: "false", description: "Stops the motion and holds the frame / on the outer element." },
      ],
    },
    {
      title: "useMicLevel",
      rows: [
        { name: "useMicLevel(stream, { floorDb, ceilDb, fps })", type: "(MediaStream | null, options?) => number", default: "-60 / -12 / 30", description: "A smoothed level 0 to 1 (fast up, slower down) from a stream your app already has; 0 without one. The hook never asks for the microphone, so pass null until the person says yes. Input at floorDb reads 0 and at ceilDb 1; fps is how often a new level reaches React, while the analyser reads every frame." },
      ],
    },
  ],
  handles: [
    "Draws a few rows of dots on a canvas at the screen's pixel ratio, sized to its container.",
    "Gives each agent state one shape you can read in a single frame: drift, wave, scan, pulse and ripple.",
    "Blends one state into the next on the motion tokens, so a quick change never jumps.",
    "Follows a voice level from the app with a fast rise and a slow fall, so it moves with syllables without flicker.",
    "Sucks the column under the pointer up like a magnet, on a spring, and lets go when the pointer leaves.",
    "Ripples out from a point when you call pulse(x), so a press on a button above it shows in the dots.",
  ],
  states: [
    { state: "First render", moves: "Nothing plays in. The strip draws the state it was given", timing: "none" },
    { state: "Idle", moves: "A flat, faint base row", timing: "still" },
    { state: "Listening", moves: "An uneven wave travels across, as tall as the voice is loud", timing: "continuous, level follows in 40ms up, 220ms down" },
    { state: "Thinking", moves: "One narrow bright band sweeps edge to edge and back, the rest dim", timing: "continuous" },
    { state: "Speaking", moves: "A broad pulse breathes out from the centre with the voice", timing: "continuous" },
    { state: "Done", moves: "A ripple runs out from the centre and settles to idle", timing: "about 2s, once" },
    { state: "State change", moves: "The old motion fades into the new one, never a cut", timing: "420ms, ease in and out" },
    { state: "Pointer over the surface", moves: "The column under it is sucked up to the top row, with a little falloff each side", timing: "spring" },
    { state: "pulse(x)", moves: "A spike at x, then a ripple running both ways that fades", timing: "1.1s, once" },
    { state: "Off screen or hidden tab", moves: "The frame loop stops and the last frame stays", timing: "none" },
    { state: "Reduced motion", moves: "Nothing travels: each state holds its shape and only the brightness follows the level", timing: "none" },
  ],
  worksWith: [
    { slug: "voice-bar", title: "Voice Bar", note: "Puts the strip along the chat composer's bottom edge, behind its buttons." },
    { slug: "voice-orb", title: "Voice Orb", note: "The same states as an orb, for a call screen rather than an input." },
    { slug: "chat-composer", title: "Chat Composer", note: "Takes the strip in its edge layer." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The canvas is aria-hidden and takes no pointer events. Say the state in text next to it, in a status line or the transcript, as Voice Bar does.",
        "Under reduced motion nothing travels: the strip holds each state's shape and only its brightness follows the level.",
        "It stops drawing while off screen or in a hidden tab, so a page full of them costs nothing at rest.",
        "The microphone is always the app's: ask for it on a click, as the demo's Use mic does, and stop its tracks when you are done.",
      ],
    },
  ],
  whenToUse: ["The edge of an input or a card in voice mode: show that the agent hears, thinks or talks.", "A level meter with character for dictation or a call, driven by useMicLevel.", "Anywhere a thin strip should carry the agent's state without words."],
  whenNotToUse: ["A big presence for a call screen: use [Voice Orb](/docs/voice-orb).", "The whole voice input with mic and close: use [Voice Bar](/docs/voice-bar).", "A spinner for a short wait: use [Agent Loader](/docs/agent-loader)."],
};

export default meta;
