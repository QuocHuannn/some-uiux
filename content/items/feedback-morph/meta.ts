import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "feedback-morph",
  title: "Feedback Morph",
  description: "A Feedback button that opens in place into a small form, a mood row, a note and Send, and closes back into itself. The send is async: it shows sending, keeps the note and offers Retry when it fails, and folds back into the button with a drawn check when it lands.",
  section: "Blocks",
  category: "Chat",
  usedFor: [
    "Feedback on an AI answer",
    "A beta feature's corner of the screen",
    "Docs page \"Was this helpful?\"",
    "In-app bug reports"
  ],
  examples: [
    {
      title: "Feedback Morph",
      controls: [
        "Send",
        "Succeeds Fails",
        "Opens",
        "Up Down",
        "Moods Attach slot"
      ],
      registry: [
        "feedback-morph"
      ],
    },
    {
      title: "A short note only",
      controls: [],
      registry: [
        "feedback-morph"
      ],
    }
  ],
  registry: [
    "feedback-morph"
  ],
  props: [
    {
      rows: [
        {
          name: "onSubmit",
          type: "(value, signal) => Promise<void>",
          description: "Sends { mood, message }. Resolve when stored, throw when it failed. The signal aborts when the form closes mid-send or unmounts."
        },
        {
          name: "label",
          type: "string",
          default: "\"Feedback\"",
          description: "The button's label."
        },
        {
          name: "icon",
          type: "ReactNode",
          default: "speech bubble",
          description: "The button's icon."
        },
        {
          name: "title",
          type: "string",
          default: "label",
          description: "The form's heading, also its accessible name."
        },
        {
          name: "placeholder",
          type: "string",
          default: "\"What would make this better?\"",
          description: "The note's placeholder."
        },
        {
          name: "moods",
          type: "FeedbackMood[] | false",
          default: "four faces",
          description: "The mood row: { value, label, icon }. false hides it. Picking the selected mood again clears it."
        },
        {
          name: "attachment",
          type: "ReactNode",
          description: "Your own attach or screenshot button, between the moods and Send. You keep its state."
        },
        {
          name: "sentLabel",
          type: "string",
          default: "\"Thanks\"",
          description: "Shown with the check in the button after a send."
        },
        {
          name: "sentFor",
          type: "number",
          default: "1600",
          description: "How long the check stays, in ms, before the label returns and the draft clears."
        },
        {
          name: "failedText",
          type: "string",
          default: "\"Couldn't send. Your note is kept, try again.\"",
          description: "The line under the note when onSubmit threw."
        },
        {
          name: "open",
          type: "boolean",
          description: "Controlled open state."
        },
        {
          name: "defaultOpen",
          type: "boolean",
          default: "false",
          description: "Open on first render, with no entrance."
        },
        {
          name: "onOpenChange",
          type: "(open) => void",
          description: "Called on open, close, Escape, a click outside and after a send."
        },
        {
          name: "side",
          type: "\"top\" | \"bottom\"",
          default: "\"bottom\"",
          description: "Which way the form grows from the button."
        },
        {
          name: "align",
          type: "\"start\" | \"end\"",
          default: "\"start\"",
          description: "The button edge the form keeps: start grows right, end grows left."
        },
        {
          name: "width",
          type: "number",
          default: "320",
          description: "The open form's width, clamped to the room beside the button less 16px."
        },
        {
          name: "className",
          type: "string",
          description: "On the wrapper, which keeps the button's size in the layout."
        }
      ]
    }
  ],
  handles: [
    "Opens the Feedback button in place into a small form: a mood row, a note, a slot for your attach button and Send. No modal, nothing behind it dims.",
    "Grows from the corner it shares with the button and shrinks back into it, so the form reads as the button opened up.",
    "Sends through your async onSubmit with an AbortSignal. Closing mid-send aborts it and keeps the note.",
    "Shows sending on the Send button, keeps the text and turns Send into Retry when the call throws, and folds back into the button with a drawn check when it lands.",
    "Keeps the draft on Escape and on a click outside. Focus moves into the note on open and back to the button on close.",
    "Sends with Cmd or Ctrl and Enter from the note."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. Closed, or open when defaultOpen",
      timing: "none"
    },
    {
      state: "Open",
      moves: "The button's label fades out, the box grows to the form, the form fades in",
      timing: "280ms ease in and out; 120ms out, then 180ms in"
    },
    {
      state: "Note grows or the failed line shows",
      moves: "The box follows the form's height",
      timing: "180ms, ease in and out"
    }
  ],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
