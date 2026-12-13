import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "voice-form",
  title: "Voice Form",
  description: "A form people can fill by talking. Press Voice fill (the microphone is asked for then, never before), say the details, press again: the recording goes to your transcribe function, and the fields it returns are filled, marked Voice until edited, and flash once. Escape discards a recording, every step is announced, errors stay inline, and typing always works. No speech SDK inside: bring any speech-to-text and extraction.",
  section: "Blocks",
  category: "Voice",
  usedFor: ["Sign-up and lead forms", "Booking details", "Support intake", "Field work on a phone", "Accessibility alternative to typing"],
  examples: [
    { title: "Voice Form", controls: ["Source", "Simulated voice My microphone", "Result", "Fills fields Hears nothing Fails"], registry: ["voice-form"] },
  ],
  registry: ["voice-form"],
  props: [
    {
      rows: [
        { name: "fields", type: "{ name, label, placeholder?, type?, required?, minLength?, autoComplete?, hint?, half? }[]", description: "The fields, two per row on wider screens (half: false spans the row). Checked on submit: required, minLength, email shape." },
        { name: "transcribe", type: "({ audio, durationMs }) => Promise<Partial<values>>", description: "Send audio (a Blob, null when simulated) to your speech-to-text and extraction, resolve with the fields you found by name. Reject to show an error; an empty result says nothing was caught." },
        { name: "source", type: "\"microphone\" | \"simulated\"", default: "\"microphone\"", description: "Microphone records with MediaRecorder after the first press. Simulated uses no microphone: demos and tests." },
        { name: "maxSeconds", type: "number", default: "30", description: "Recording stops by itself after this long." },
        { name: "defaultValues", type: "Record<string, string>", description: "Values to start with." },
        { name: "onSubmit", type: "(values) => void | Promise<void>", description: "Called with valid values; the button shows loading while it runs." },
        { name: "title / description", type: "ReactNode", default: "\"Your details\"", description: "The card heading and what to say." },
        { name: "labels", type: "Partial<VoiceFormLabels>", description: "Every string, including the status lines and the validation messages." },
      ],
    },
  ],
  handles: [
    "Asks for the microphone only on the first press; denied, unavailable and unsupported recording each get a plain sentence, and the form keeps working by typing.",
    "Stops the microphone after each recording and when the form unmounts; ignores a late transcription after Clear or a new recording.",
    "A role=\"status\" line says listening, working and what was filled; the first invalid field takes focus on submit.",
  ],
  states: [
    { state: "Recording", moves: "The button's bars follow the voice; a clock counts in the footer", timing: "live" },
    { state: "Working", moves: "The bars blend into a slow wave", timing: "500ms blend" },
    { state: "Filled", moves: "Each filled field flashes once, one after another, and keeps a Voice mark", timing: "900ms, 70ms apart" },
    { state: "Nothing caught or failed", moves: "A cross on the button; the reason in the footer", timing: "180ms" },
    { state: "Reduced motion", moves: "No flash; the Voice mark shows what was filled", timing: "0ms" },
  ],
  worksWith: [
    { slug: "voice-button", title: "Voice Button", note: "The button in the header." },
    { slug: "live-waveform", title: "Live Waveform", note: "useMicrophone, which this form uses to open the microphone." },
  ],
  notes: [
    {
      title: "Wiring transcribe",
      paragraphs: [
        "Upload the Blob to your server, run speech-to-text, then ask a model (or a parser) to pull out the fields by name and return them as JSON. Return only what was said; leave out fields that were not mentioned.",
      ],
    },
  ],
  whenToUse: [
    "Short forms people may prefer to say than type: names, contact details, a booking, an address.",
  ],
  whenNotToUse: [
    "Long free text: use dictation with a [Voice Button](/docs/voice-button) in the text field.",
    "Sensitive values such as passwords or card numbers: do not offer voice for them.",
  ],
};

export default meta;
