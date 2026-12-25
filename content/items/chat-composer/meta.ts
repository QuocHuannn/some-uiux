import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "chat-composer",
  title: "Chat Composer",
  description: "The input of an agent: write, attach, pick a model and how much it may do on its own, connect apps - then send.",
  section: "Blocks",
  category: "Chat",
  usedFor: [
    "Prompt box for agents",
    "Attach files to a prompt",
    "Pick a model",
    "Set permission mode",
    "Dictate a message"
  ],
  examples: [
    {
      title: "Chat Composer",
      controls: [
        "Width",
        "640px 360px",
        "Bottom row"
      ],
      registry: [
        "chat-composer"
      ],
    }
  ],
  registry: [
    "chat-composer"
  ],
  props: [
    {
      rows: [
        {
          name: "onSubmit",
          type: "(message: ComposerMessage) => void",
          description: "Enter or the send button. Gets { text, model, mode, attachments, apps, folder }; clears the text and attachments after."
        },
        {
          name: "value / defaultValue / onValueChange",
          type: "string / string / (v) => void",
          default: "\"\"",
          description: "The text, controlled or not."
        },
        {
          name: "placeholder",
          type: "string",
          default: "\"Ask anything…\"",
          description: "Shown while empty."
        },
        {
          name: "busy / onStop",
          type: "boolean / () => void",
          default: "false",
          description: "While busy the send button becomes Stop and a light band travels around the card border, fading in and out with the state. Reduced motion shows a still accent ring. Tint it with --su-accent."
        },
        {
          name: "models",
          type: "ComposerModel[]",
          default: "built-in list",
          description: "{ id, name, detail?, icon? }. Without an icon, the provider logo is picked from the name."
        },
        {
          name: "model / defaultModel / onModelChange",
          type: "string / string / (id) => void",
          default: "first model",
          description: "The chosen model."
        },
        {
          name: "mode / defaultMode / onModeChange",
          type: "\"ask\" | \"auto\" | \"full\"",
          default: "\"ask\"",
          description: "How much the agent may do on its own: Ask before acting, Auto-approve safe actions, Full access."
        },
        {
          name: "attachments / onAttachmentsChange",
          type: "ComposerAttachment[] / (a) => void",
          default: "[]",
          description: "{ id, name, kind?, size?, progress? } shown as removable tiles above the text. Tiles land one by one; progress (0 to 1) fills a thin bar until it reaches 1."
        },
        {
          name: "onAttach",
          type: "(kind: \"file\" | \"image\" | \"folder\" | \"link\") => void",
          description: "The + menu: Upload a file, Add an image, Attach a folder, Paste a link. Open your picker and add the result to attachments."
        },
        {
          name: "apps",
          type: "ComposerApp[]",
          default: "built-in list",
          description: "{ id, name, icon? } the agent can be connected to. Without an icon, the brand logo is picked from the name. [] hides the apps menu."
        },
        {
          name: "connectedApps / defaultConnectedApps / onConnectedAppsChange",
          type: "string[] / string[] / (ids) => void",
          default: "[\"chat\"]",
          description: "Ids of the apps that are on."
        },
        {
          name: "folders",
          type: "string[]",
          default: "built-in list",
          description: "Working folders offered in the bottom row. [] hides the folder picker."
        },
        {
          name: "folder / defaultFolder / onFolderChange",
          type: "string | null / string | null / (f) => void",
          default: "null",
          description: "The working folder; null is none."
        },
        {
          name: "dictation",
          type: "{ listening, transcript?, onToggle }",
          description: "Shows the mic. You run speech recognition; the live transcript is shown while listening."
        },
        {
          name: "footer",
          type: "ReactNode | false",
          description: "Replace the bottom row, or false to hide it."
        },
        {
          name: "maxRows",
          type: "number",
          default: "8",
          description: "The text area grows up to this many rows, then scrolls."
        },
        {
          name: "disabled",
          type: "boolean",
          default: "false",
          description: "Disables the whole composer."
        },
        {
          name: "className",
          type: "string",
          description: "On the outer element."
        },
        {
          name: "emoji",
          type: "boolean",
          default: "false",
          description: "An emoji button before the mic: the picker opens above it and puts the emoji at the caret."
        },
        {
          name: "actions",
          type: "ReactNode",
          description: "Extra toolbar buttons after the mic and before send, such as a close button for a voice mode."
        },
        {
          name: "send",
          type: "boolean | \"auto\"",
          default: "true",
          description: "The send button. \"auto\" shows it only once there is something to send and dictation is off; Stop still shows while busy."
        },
        {
          name: "fill",
          type: "ReactNode",
          description: "Fills the free toolbar space between the left and right buttons, never under a button."
        },
        {
          name: "edge",
          type: "ReactNode",
          description: "A layer along the card's bottom edge behind everything (voice dots in a voice mode). It adds no height; the toolbar buttons get a solid fill so it never shows through them."
        },
        { name: "Sample data", type: "-", description: "The sample shows only while none of models, apps, folders, defaultConnectedApps, agents or skills is given. Pass one, and what is missing is left out." },
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
