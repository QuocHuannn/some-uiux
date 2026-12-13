import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "open-in-ai",
  title: "Open in AI",
  description: "A prompt someone hands to their coding agent. The first lines show, the rest folds away; Copy prompt copies it and Open in starts a new chat in Claude, ChatGPT or Cursor with it filled in. Give it a second prompt with a key in it and it offers Safe or Include my key, while the links always stay safe.",
  section: "Blocks",
  category: "Content",
  usedFor: [
    "Set up with AI",
    "A docs page as a prompt",
    "An install guide",
    "An onboarding step",
    "A support answer"
  ],
  examples: [
    {
      title: "Open in AI",
      controls: [
        "Fold after",
        "6 lines 3 lines",
        "Secure prompt"
      ],
      registry: [
        "open-in-ai"
      ],
    },
    {
      title: "Your own apps",
      controls: [],
      registry: [
        "open-in-ai"
      ],
    },
    {
      title: "Too long for a link",
      controls: [],
      registry: [
        "open-in-ai"
      ],
    }
  ],
  registry: [
    "open-in-ai"
  ],
  props: [
    {
      rows: [
        {
          name: "promptrequired",
          type: "string",
          default: "required",
          description: "The prompt. Open in always sends this one."
        },
        {
          name: "securePrompt",
          type: "string",
          description: "The same prompt with a key in it. Adds Safe / Include my key; only Copy uses it."
        },
        {
          name: "secret",
          type: "string",
          description: "The key inside securePrompt, masked to its last 4 characters in the preview."
        },
        {
          name: "providers",
          type: "OpenInProvider[]",
          default: "Claude, ChatGPT, Cursor",
          description: "Each { id, label, href(text), home, icon }. openInPresets() returns the built-in ones, openInPresets(\"claude\", \"cursor\") a few of them in that order; [] hides Open in. openInUrl, openInHome, fitsUrl and maskSecret are exported for your own buttons."
        },
        {
          name: "foldLines",
          type: "number",
          default: "6",
          description: "Lines shown before Show all."
        },
        {
          name: "maxUrl",
          type: "number",
          default: "6000",
          description: "Longest link handed out. Longer: Open in copies, then opens the app's new chat."
        },
        {
          name: "onCopy",
          type: "(which: \"safe\" | \"secret\") => void",
          description: "After a copy. Show a toast here."
        },
        {
          name: "onOpen",
          type: "(id, how: \"link\" | \"copy\") => void",
          description: "After an Open in press, and whether it went as a link or copy-then-open."
        },
        {
          name: "label",
          type: "string",
          default: "\"Prompt\"",
          description: "The accessible name of the preview."
        },
        {
          name: "copy",
          type: "{ safe?, secret?, safeNote?, secretNote?, copy?, copied?, openIn?, footer? }",
          description: "Your words."
        },
        {
          name: "copyButtonProps",
          type: "Record<`data-${string}`, string>",
          description: "data-* attributes on the Copy prompt button, such as an analytics hook."
        },
        {
          name: "className",
          type: "string",
          description: "Classes for the outer column."
        }
      ]
    }
  ],
  handles: [
    "Shows the first six lines of the prompt with the rest folded behind Show all, so a long prompt never takes half the screen.",
    "Copy prompt confirms in place for a moment and tells your app through onCopy, where you can show a toast.",
    "Open in starts a new chat in Claude, ChatGPT or Cursor with the prompt filled in. Pass your own providers, or none.",
    "With securePrompt it offers Safe or Include my key. Copy uses the choice; the Open in links always carry the safe prompt, because a link ends up in history and on the chat app's servers.",
    "Masks the secret in the preview down to its last four characters, so a screen share never shows the key.",
    "A prompt too long for a link (over 6,000 characters) is copied first, then the app opens on a new chat, with a note to paste."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing moves: the prompt shows folded",
      timing: "none"
    },
    {
      state: "Show all",
      moves: "The rest of the prompt unfolds and the chevron turns",
      timing: "200ms, ease out"
    },
    {
      state: "Copy prompt",
      moves: "The label changes to Copied with a check, then back after 1.5s",
      timing: "120ms, ease out"
    },
    {
      state: "Include my key",
      moves: "The thumb slides, the note turns amber and the preview frame gets an amber ring",
      timing: "120ms, ease in-out"
    },
    {
      state: "Reduced motion",
      moves: "The fold and the label change at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "code-block",
      title: "Code Block",
      note: "For the snippets someone pastes by hand next to the prompt."
    },
    {
      slug: "toast",
      title: "Toast",
      note: "Say Prompt copied from onCopy."
    },
    {
      slug: "settings-layout",
      title: "Settings",
      note: "The license key settings that hold the key the secure prompt carries."
    },
    {
      slug: "segmented-control",
      title: "Segmented Control",
      note: "The Safe / Include my key choice."
    }
  ],
  notes: [],
  whenToUse: [
    "Handing a setup or install prompt to someone's coding agent, with Copy and a one-click new chat."
  ],
  whenNotToUse: []
};

export default meta;
