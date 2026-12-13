import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "save-state",
  title: "Save State",
  description: "Autosave status for the header of an editor. It says whether the edits are saving, saved and how long ago, failed with a Retry, waiting offline, or changed by someone else with Review, Keep mine and Keep theirs. You run the save; it shows the state you pass.",
  section: "Components",
  category: "Feedback",
  usedFor: [
    "Prompt editor header",
    "Agent instructions",
    "Doc and note editors",
    "Settings that save on change",
    "Offline-first forms"
  ],
  examples: [
    {
      title: "Save State",
      controls: [
        "State",
        "Idle Saving Saved Failed Offline Conflict",
        "Look",
        "Inline Pill",
        "Size",
        "md sm",
        "Actions"
      ],
      registry: [
        "save-state"
      ],
    },
    {
      title: "Autosave as you type",
      controls: [
        "Next save fails Offline"
      ],
      registry: [
        "save-state"
      ],
    },
    {
      title: "Edited elsewhere",
      controls: [],
      registry: [
        "save-state"
      ],
    }
  ],
  registry: [
    "save-state"
  ],
  props: [
    {
      rows: [
        {
          name: "state",
          type: "\"idle\" | \"saving\" | \"saved\" | \"failed\" | \"offline\" | \"conflict\"",
          description: "What happened to the edits. Controlled."
        },
        {
          name: "lastSavedAt",
          type: "number | Date",
          description: "When the last save landed: Saved 2m ago, and Last saved 2m ago on a failure. Idle with a time reads Saved."
        },
        {
          name: "now",
          type: "number",
          default: "Date.now()",
          description: "Fixes the clock for tests and screenshots. Without it the time refreshes every 30s."
        },
        {
          name: "queued",
          type: "number",
          default: "0",
          description: "Edits waiting while offline: 3 edits will save when back online."
        },
        {
          name: "error",
          type: "ReactNode",
          description: "Why the save failed, in the Retry tooltip."
        },
        {
          name: "conflictBy",
          type: "string",
          description: "Who changed it elsewhere: Edited elsewhere by Mai Tran."
        },
        {
          name: "onRetry",
          type: "() => void",
          description: "Shows Retry on a failure."
        },
        {
          name: "onReview",
          type: "() => void",
          description: "Shows Review on a conflict, to open a compare view."
        },
        {
          name: "onResolve",
          type: "(choice: \"mine\" | \"theirs\") => void",
          description: "Shows Keep mine and Keep theirs on a conflict."
        },
        {
          name: "variant",
          type: "\"inline\" | \"pill\"",
          default: "\"inline\"",
          description: "Text in a header row, or the status on a hairline pill with the actions beside it."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\"",
          default: "\"md\"",
          description: "12 or 12.5px text; the actions are 24 or 28px buttons."
        }
      ]
    }
  ],
  handles: [
    "Says what happened to the edits in six states: no changes yet, saving, saved with how long ago, could not save, offline and edited elsewhere.",
    "Keeps the time fresh (Saved 2m ago, 3h ago, yesterday) every 30 seconds without saying it again to a screen reader.",
    "Offers Retry on a failure, with the reason in its tooltip, and Review, Keep mine and Keep theirs on a conflict, each through your callback.",
    "Counts the edits that wait while offline: 3 edits will save when back online.",
    "Sits as plain text in a header row, or on a hairline pill, in two sizes.",
    "Stays controlled: you own the save, it only shows the state you pass."
  ],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
