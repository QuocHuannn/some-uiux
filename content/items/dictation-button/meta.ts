import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dictation-button",
  title: "Dictation Button",
  description: "Speech to text for a field. The mic opens into a recording pill, discard, a live waveform, the time and done, and your words appear in the field as you speak, lighter while the source may still change them, until they settle. The microphone is asked for only on that press, a refusal or a missing microphone ends in a plain sentence with Retry, and the speech source is yours: the browser's own recognition, a script for demos, or any service behind a small adapter.",
  section: "Blocks",
  category: "Voice",
  usedFor: ["Dictating a chat message", "Voice input in a form field", "Hands-free notes on a phone", "Speech-to-text behind your own speech service"],
  examples: [
    { title: "Dictation Button", controls: ["Speech", "Scripted Scripted, mic refused This browser"], registry: ["dictation-button", "segmented-control"] },
    { title: "In your own field", controls: [], registry: ["dictation-button"] },
  ],
  registry: ["dictation-button"],
  props: [
    {
      title: "DictationComposer",
      rows: [
        { name: "source", type: "DictationSource", description: "The speech source: browserSpeechSource(), scriptedSpeechSource({ phrases }) or your own adapter." },
        { name: "value / defaultValue / onValueChange", type: "string / string / (v) => void", description: "The field. Finished dictation is appended after a space; sending clears it." },
        { name: "onSend", type: "(text) => void | Promise", description: "Enter or the send button. A promise shows a spinner; a rejection keeps the text. Without it sending is simulated." },
        { name: "simulated", type: "boolean", description: "Say in the announcement that the demo is scripted and no microphone is used." },
        { name: "placeholder / aria-label", type: "string", default: "\"Write a message, or dictate it\" / \"Message\"", description: "The field's hint and name." },
        { name: "maxSeconds / onStateChange / disabled", type: "number / (status, error?) => void / boolean", default: "90", description: "A take finishes on its own after maxSeconds (0: no limit); every status change is reported with its error code." },
      ],
    },
    {
      title: "DictationButton",
      rows: [
        { name: "source", type: "DictationSource", description: "The speech source." },
        { name: "onWords / onInsert / onDiscard", type: "(t) => void / (text) => void / () => void", description: "Live { settled, guess } words to draw in your field (guess muted), the finished text to append, and a discarded take." },
        { name: "returnFocus", type: "() => HTMLElement | null", description: "Where focus goes after Done; the caret lands at the end of a text field. Defaults to the mic." },
        { name: "dictation", type: "Dictation", description: "A machine from useDictationState shared with your field; without it the button keeps its own." },
        { name: "label / simulated / maxSeconds / onStateChange / disabled", type: "string / boolean / number / fn / boolean", default: "\"Speak to type\"", description: "The mic's name and tooltip, and the same options as the composer." },
      ],
    },
    {
      title: "Speech sources",
      rows: [
        { name: "browserSpeechSource", type: "({ lang?, levels? }) => DictationSource", default: "\"en-US\", true", description: "The browser's speech recognition with a level meter on the same stream. Asks for the microphone when called and releases it on finish, discard, error and unmount. Rejects with unsupported where the browser has none." },
        { name: "scriptedSpeechSource", type: "({ phrases, deny?, startDelay?, wordMs? })", description: "Plays phrases word by word, showing a wrong guess before some words settle, with a speech-like level; never touches the microphone. deny: true makes each start fail the way a refused permission does." },
        { name: "DictationSource", type: "(handlers, signal) => Promise<{ stop(): Promise<string> }>", description: "Your adapter. It receives three callbacks and an AbortSignal: report words with onWords({ settled, guess }), loudness from 0 to 1 with onVolume, and a failure mid-take with onFail(code). Settle the promise when audio is flowing, or throw a DictationError (not-allowed when permission was refused). When the signal aborts, stop everything." },
        { name: "useDictationState", type: "(options) => Dictation", description: "The state machine: status (idle, starting, listening, finishing, blocked, failed), transcript, error, levelRef, startedAtRef, start, finish, cancel, dismiss." },
      ],
    },
  ],
  handles: [
    "Nothing touches the microphone until the mic is pressed; with the browser source the permission prompt appears on that press, and the stream and audio context are released when the take ends.",
    "The pill opens over the mic's spot with a clip reveal; done sits where the mic was, so a second press lands on it.",
    "The waveform is a canvas of thin 2px bars filling its width. Every 75ms the newest loudness joins at the right edge and older ones move left; between samples each bar closes in on its target, so heights never jump. React does not re-render for it. When listening stops the bars sink to dots and the loop ends.",
    "The timer counts whole seconds in tabular figures; a take stops by itself after maxSeconds.",
    "Live words show in the field with the guesses muted; done appends the settled text, discard drops it, and either way the field comes back with your earlier text intact.",
    "Refused, missing or unsupported microphones, silence and dropped connections each get a short label and a sentence on how to fix it, with Retry where retrying can help.",
  ],
  states: [
    { state: "Idle", moves: "The mic button", timing: "none" },
    { state: "Starting", moves: "The pill clips open from the mic; done spins while the source starts", timing: "240ms" },
    { state: "Listening", moves: "Bars travel right to left with the voice, the timer ticks, guesses settle", timing: "75ms samples, per-frame easing" },
    { state: "Finishing", moves: "Done spins; bars sink to dots", timing: "until settled" },
    { state: "Blocked / failed", moves: "The pill shows an icon, a short label, Retry and close", timing: "240ms" },
    { state: "Reduced motion", moves: "No clip reveal or face fade; the bars hold one shape that rises and falls with the voice instead of travelling", timing: "0ms" },
  ],
  worksWith: [
    { slug: "voice-button", title: "Voice Button", note: "A push-to-talk look for apps that already handle the audio themselves." },
    { slug: "voice-bar", title: "Voice Bar", note: "A full voice mode where the agent listens, thinks and speaks back." },
    { slug: "chat-composer", title: "Chat Composer", note: "The full agent input; use DictationButton in your own field when you need real speech to text." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Mic, discard, done and Retry are buttons with names and tooltips. Pressing the mic moves focus to done; done returns it to the field with the caret after the new words; discard and close return it to the mic; a refused start puts it on Retry. Only the controls on screen are in the tab order.",
        "Escape discards a take (or closes a problem) from anywhere in the composer and Enter adds the text. A polite status line says when listening starts (and whether the demo is scripted), when it finishes, how many words were added, that a take was discarded, and what failed with how to fix it; live words are not read out. The timer is a role=timer and the waveform is hidden from assistive tech.",
        "Problems are never colour alone: a crossed-out mic or an alert icon comes with words.",
      ],
    },
    {
      title: "Privacy",
      paragraphs: [
        "Some browsers send speech to their vendor's servers to recognise it. Say so in your product if it matters, or write a DictationSource for a service you trust. Nothing is recorded or kept by the component; text arrives as strings.",
      ],
    },
  ],
  whenToUse: ["A field or chat composer where people may prefer to speak than type, with the text under their control before it is sent."],
  whenNotToUse: [
    "Recording audio to send as a voice message: use [Voice Recorder](/docs/voice-recorder).",
    "A spoken conversation with an agent: use [Voice Bar](/docs/voice-bar) or [Voice Session](/docs/voice-session).",
  ],
};

export default meta;
