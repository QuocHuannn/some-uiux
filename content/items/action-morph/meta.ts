import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "action-morph",
  title: "Action Morph",
  description: "A floating create button that grows as one surface into a short menu of create actions, then into a small composer for the one you picked, and folds back into the button with a drawn check once your save lands. Failed saves keep the draft, and every action keeps its own draft while you move around.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "A create button for prompts, notes and eval runs in an AI workspace",
    "Quick capture on a phone screen without opening a page",
    "Adding a tag, a note or a follow-up to the conversation you are reading",
    "The add button of a board when each kind of card needs a title first"
  ],
  examples: [
    { title: "Action Morph", controls: ["Corner", "End Start", "Next save", "Succeeds Fails"], registry: ["action-morph"] },
    { title: "Many actions and long labels", controls: [], registry: ["action-morph"] }
  ],
  registry: ["action-morph"],
  props: [
    {
      rows: [
        { name: "actions", type: "ActionMorphAction[]", description: "{ id, label, description?, icon?, shortcut?, composer }. Two to four read best; past about six the menu scrolls." },
        { name: "label", type: "string", default: "\"Create\"", description: "The button's accessible name and the menu's title." },
        { name: "onSubmit", type: "(submission) => void | Promise<unknown>", description: "Gets { action, text, choice? } with the text trimmed. Return your save's promise and Submit spins until it settles. If the promise rejects, the text stays in the field and errorText appears under it." },
        { name: "corner", type: "\"end\" | \"start\"", default: "\"end\"", description: "Which lower corner holds the button. The panel opens upward and toward the opposite side." },
        { name: "resetAfter", type: "number", default: "1600", description: "How long the check stays, in ms, before the plus turns back in." },
        { name: "errorText", type: "string", default: "\"Couldn't save. Your draft is kept, try again.\"", description: "Shown under the field and announced when onSubmit rejects." },
        { name: "className", type: "string", description: "On the root, which keeps the button's 56px in the layout. The component does not place itself: put it in a fixed or absolute box at the matching corner." }
      ]
    },
    {
      title: "ActionMorphComposer",
      rows: [
        { name: "title", type: "string", description: "The composer's heading and the form's accessible name." },
        { name: "placeholder", type: "string", description: "The field's placeholder." },
        { name: "multiline", type: "boolean", default: "false", description: "A text area that grows to about six lines and submits with Cmd or Ctrl and Enter. Without it, a one-line field that submits with Enter." },
        { name: "choices", type: "{ label, options, defaultValue? }", description: "A row of radio choices under the field, sent as choice. The first option is picked unless defaultValue says otherwise." },
        { name: "submitLabel", type: "string", default: "\"Add\"", description: "The Submit button's label." },
        { name: "successLabel", type: "string", default: "\"Saved\"", description: "Announced after a save and added to the button's name while the check shows." },
        { name: "emptyHint", type: "string", default: "\"Write something first\"", description: "Shown under the field when Submit is pressed with nothing written." }
      ]
    }
  ],
  handles: [
    "Grows the 56px button into the menu, the menu into a composer and the composer back into the button as one surface: width, height and corner radius ride springs that overshoot a hair when opening up and land exactly when shrinking.",
    "Pins every face at its own size and lets the surface reveal it, so text never reflows mid-spring. Picking an action pushes the menu out to one side and brings its composer in from the other; on open, the menu rows rise in one by one.",
    "Moves a highlight between actions as the pointer or the arrow keys go, and opens a composer from its letter shortcut while the menu is open.",
    "Validates an empty submit in place, shows a spinner while your onSubmit runs, keeps the draft and shows errorText when it rejects, and folds into a green button with a drawn check when it lands.",
    "Keeps a draft and a choice per action while mounted, so going back to the menu, closing, or a failed save never loses text.",
    "Escape steps back from the composer to the menu, then closes; a press outside or tabbing away closes and keeps the drafts. Focus moves into each face and back to the button.",
    "Caps the menu at min(16rem, 100vw - 2rem) and the composer at min(20rem, 100vw - 2rem), so both fit a 390px phone."
  ],
  states: [
    { state: "First render", moves: "The button only", timing: "none" },
    { state: "Open the menu", moves: "The circle grows into the panel with a little bounce, its colour turns to the card, rows rise in one after another", timing: "spring (stiffness 420, damping 32); rows 180ms, 25ms apart" },
    { state: "Menu to composer and back", moves: "The surface springs to the new face's size; the new face slides 24px in from the far side while the old one slides out", timing: "spring; 180ms in, 120ms out" },
    { state: "Empty submit or failed save", moves: "The field shakes and the message rises in; the surface grows to fit it", timing: "280ms shake, 180ms message" },
    { state: "Saved", moves: "The composer folds into the button without overshoot, the button turns green and the check draws itself; then the plus turns back in", timing: "critically damped spring; check 180ms; plus 280ms after resetAfter" },
    { state: "Reduced motion", moves: "The size jumps and faces only crossfade: no slide, stagger, shake, press scale or spin", timing: "180ms fade" }
  ],
  worksWith: [
    { slug: "speed-dial", title: "Speed Dial", note: "Alternative: actions that run at once, with nothing to type." },
    { slug: "feedback-morph", title: "Feedback Morph", note: "Alternative: one labelled button that opens one feedback form, with moods and an attach slot." },
    { slug: "dialog", title: "Dialog", note: "Alternative: a form with several fields, or one that needs the whole screen's attention." },
    { slug: "toast", title: "Toast", note: "Pairs with it: point to the new item (Open, Undo) after a save." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The button has aria-haspopup=\"menu\", and its name adds the success label while the check shows. Actions sit in an element with role=\"menu\" whose name comes from the visible heading. Each action is a menuitem button and only the active one is in the tab order (arrows wrap, Home and End jump); aria-keyshortcuts names its letter.",
        "Each composer is a form named by its title. An empty submit or a failed save sets aria-invalid on the field and points aria-describedby at the message. While the save runs, the form carries aria-busy. Hints, errors and the saved message are read out through an aria-live=\"polite\" region. Focus moves into every new face (the active action, the field) and back to the button on Escape, Close or after a save."
      ]
    },
    {
      title: "Action Morph, Feedback Morph or Speed Dial",
      paragraphs: [
        "Use Action Morph when a page has a few things people create often and each needs a line of input first: a prompt, a note, an eval run. Use Feedback Morph for a single feedback form behind a labelled button, with moods and an attach slot. Use Speed Dial when the actions run as soon as they are picked."
      ]
    }
  ],
  whenToUse: [
    "Two to four frequent create actions that each need a title or a short note, kept in one corner button.",
    "Phone layouts where a corner button should open into a small form without leaving the page."
  ],
  whenNotToUse: [
    "Actions that run immediately with no input: use [Speed Dial](/docs/speed-dial) or a [Menu](/docs/menu).",
    "One feedback form behind a labelled button: use [Feedback Morph](/docs/feedback-morph).",
    "Forms with several fields or attachments: use a [Dialog](/docs/dialog) or a [Drawer](/docs/drawer)."
  ]
};

export default meta;
