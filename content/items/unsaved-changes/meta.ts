import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "unsaved-changes",
  title: "Unsaved Changes",
  description:
    "Keeps edits from being lost on the way out. useUnsavedChanges asks before a reload or tab close, and its confirmLeave() opens a dialog with Keep editing, Discard and Save before any navigation your app starts, resolving true when it is fine to go. UnsavedBar is the save bar that rises while there are changes, nudges when a leave was stopped, shows the saved state, and gives focus back to the field you came from when it goes.",
  section: "Blocks",
  category: "Safeguards",
  usedFor: [
    "Settings and profile forms with an explicit Save",
    "Editors and dialogs where navigating away throws work away",
    "Agent configuration screens that are edited, then deployed",
  ],
  examples: [
    { title: "Unsaved Changes", controls: ["Save", "Succeeds Fails"], registry: ["unsaved-changes"] },
    { title: "Save bar", controls: [], registry: ["unsaved-changes"] },
  ],
  registry: ["unsaved-changes"],
  props: [
    {
      title: "useUnsavedChanges",
      rows: [
        { name: "when", type: "boolean", default: "required", description: "There are unsaved changes." },
        { name: "onSave", type: "() => unknown", description: "Offers Save and leave. The dialog stays open until it settles; a thrown Error's message shows in the dialog." },
        { name: "onDiscard", type: "() => unknown", description: "Runs on Discard, before confirmLeave resolves true." },
        { name: "beforeUnload", type: "boolean", default: "true", description: "The browser's own prompt on reload or tab close while `when`." },
        { name: "messages", type: "Partial<UnsavedMessages>", description: "The dialog's strings." },
        { name: "returns", type: "{ confirmLeave, dialog, asking }", description: "Await confirmLeave() before navigating; render dialog once; asking is true while it is open." },
      ],
    },
    {
      title: "UnsavedBar",
      rows: [
        { name: "dirty / onSave / onDiscard", type: "boolean / () => unknown / () => void", default: "required / required / -", description: "Shows while dirty. Save resolves to the saved state; throwing shows failedText and keeps the bar." },
        { name: "nudge", type: "number", default: "0", description: "Bump it when confirmLeave said no: one shake and an amber ring." },
        { name: "restoreFocus", type: "() => HTMLElement | null", description: "Where focus goes when the bar hides while focused. Default: the element focused before the bar." },
        { name: "message / saveLabel / savingLabel / discardLabel / savedText / failedText", type: "ReactNode / string", description: "Every visible string." },
        { name: "position / announce", type: "\"sticky\" | \"static\" / boolean", default: "\"sticky\" / true", description: "Sticks to the bottom of the scrolling container or stays in flow; polite announcements." },
      ],
    },
  ],
  handles: [
    "Calls to confirmLeave while the dialog is open share one answer; a form that becomes clean answers it with true, and unmounting answers false.",
    "The dialog opens on Keep editing, so Enter or Escape keeps the work; Discard and Save are one press each.",
    "A failed save keeps the dialog (or the bar) with the reason, and the edits stay.",
    "The bar rises while dirty and folds away after the saved check; it is inert while hidden.",
    "When Save, Discard or the bar itself goes away under focus, focus returns to the field the person came from.",
  ],
  states: [
    { state: "Dirty", moves: "The bar unfolds and rises 12px", timing: "glide, 280ms" },
    { state: "Nudge", moves: "One shake and an amber ring", timing: "360ms" },
    { state: "Saved", moves: "A check draws, then the bar folds away", timing: "180ms; 1.6s hold" },
    { state: "Reduced motion", moves: "No rise, no shake; the ring alone marks the nudge", timing: "0ms" },
  ],
  worksWith: [
    { slug: "settings-layout", title: "Settings Layout", note: "A full settings page; its save bar warns on tab close, this one also guards in-app navigation." },
    { slug: "save-state", title: "Save State", note: "For editors that save as you type, where nothing is ever unsaved for long." },
  ],
  notes: [
    {
      title: "Routers",
      paragraphs: [
        "The hook does not know your router. Await confirmLeave() in your own link and tab handlers, or in your router's navigation guard, and only navigate when it resolves true.",
      ],
    },
  ],
  whenToUse: [
    "Forms with an explicit Save, where leaving with edits would lose them.",
  ],
  whenNotToUse: [
    "Editors that autosave: use [Save State](/docs/save-state) to show the saves instead.",
    "A full settings page with section nav and danger zone: [Settings Layout](/docs/settings-layout) has its own save bar.",
  ],
};

export default meta;
