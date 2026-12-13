import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dtmf-keypad",
  title: "DTMF Keypad",
  description:
    "A twelve-key phone keypad for voice agents on a call: buffered mode collects digits in a field the person can correct before Send, immediate mode sends each key as it is pressed (a live phone menu). The grid is one tab stop with arrow keys, typing 0–9, * or # presses the keys, a pressed key lights up, a quiet local tone plays from the key's two frequencies, and a status line says what was sent. You send the tones through your own call stack.",
  section: "Blocks",
  category: "Voice",
  usedFor: ["Extension or PIN during a voice call", "Navigating a phone menu", "Voice agent handing off to a phone line", "Account number entry for a support bot"],
  examples: [
    { title: "DTMF Keypad", controls: ["Mode", "Buffered Immediate", "Call", "Connected Connecting", "Letters", "On Off", "Tone", "On Off"], registry: ["dtmf-keypad"] },
    { title: "In a phone menu", controls: [], registry: ["dtmf-keypad"] },
  ],
  registry: ["dtmf-keypad"],
  props: [
    {
      rows: [
        { name: "mode", type: "\"buffered\" | \"immediate\"", default: "\"buffered\"", description: "Collect digits in a field and send them with Send (or Enter), or send each key as it is pressed." },
        { name: "onPress", type: "(key: DtmfKey) => void", description: "Every key as it is pressed, in both modes. In immediate mode, send the tone here." },
        { name: "onSend", type: "(sequence: string) => void", description: "The whole sequence (buffered mode); the field clears after it." },
        { name: "value / defaultValue / onValueChange", type: "string", description: "The digits in the field (buffered mode). Anything but 0–9, * and # is dropped, pasted text included." },
        { name: "maxLength", type: "number", description: "Longest sequence the field takes; further presses are ignored." },
        { name: "letters", type: "boolean", default: "true", description: "The letters under 2 to 9." },
        { name: "tone / toneVolume", type: "boolean / number", default: "true / 0.15", description: "A 120ms local tone from the key's two DTMF frequencies, made on the first press. Feedback only; it does not reach the call." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "Keys 40 or 48px tall." },
        { name: "disabled", type: "boolean", default: "false", description: "Turns every key off, e.g. until the call connects." },
        { name: "header", type: "ReactNode", description: "A line above the keys: a prompt, who is listening." },
        { name: "labels", type: "Partial<DtmfKeypadLabels>", description: "Every string: keypad, sequence, placeholder, backspace, send, sent(sequence), idle." },
      ],
    },
  ],
  handles: [
    "The keys are one tab stop: arrows move across the 3×4 grid (wrapping), Home and End go to the ends of a row, Enter or Space presses.",
    "Typing 0–9, * or # on the grid or at the end of the field presses that key, with its light and tone; Backspace deletes and Shift+Enter sends from the grid, Enter sends from the field.",
    "Each key is named with its letters (\"2 ABC\", \"Star\", \"Pound\") and its keyboard shortcut; a role=\"status\" line says \"Sent 2047#\", again when the same sequence is sent twice.",
    "Synthesizes the press tone with Web Audio (no audio file) in a context made on the first press, closed on unmount, and silent where audio is not allowed.",
    "On phones the field does not open the system keyboard, so the on-screen keys stay in view.",
  ],
  states: [
    { state: "Key pressed", moves: "The key tints with the accent, then fades back", timing: "140ms, then 120ms ease out" },
    { state: "Key held down", moves: "The key shrinks to 97% like every kit button", timing: "120ms" },
    { state: "Buffered, empty", moves: "Send and Delete are off", timing: "none" },
    { state: "Immediate", moves: "The line above the keys shows the keys sent so far, newest on the right", timing: "none" },
    { state: "Disabled", moves: "Every key and the field are off", timing: "none" },
    { state: "Reduced motion", moves: "The tint appears and goes without the press scale", timing: "0ms" },
  ],
  worksWith: [
    { slug: "voice-session", title: "Voice Session", note: "Opens the keypad from its control bar during a call." },
    { slug: "call-overlay", title: "Call Overlay", note: "The call around it." },
    { slug: "otp-input", title: "OTP Input", note: "For codes typed on a screen rather than sent as tones." },
  ],
  notes: [],
  whenToUse: [
    "A voice agent on a phone call that has to pass a menu, an extension or a PIN.",
    "A web call into a phone system that still asks for keypresses.",
  ],
  whenNotToUse: [
    "A one-time code the person types into your app: use [OTP Input](/docs/otp-input).",
    "A phone number field in a form: use a text input with a phone format.",
  ],
};

export default meta;
