import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "starter-prompts",
  title: "Starter Prompts",
  description:
    "The first screen of an AI chat, before anyone has typed. A greeting, a few ideas sorted into tabs that a person can page through, and a message box: picking an idea writes its full request into the box, ready to edit and send. Sending can be stopped, and a failed send keeps the text with the reason and Try again.",
  section: "Components",
  category: "Chat",
  usedFor: ["A new chat or a new agent thread", "Hinting at the jobs an assistant handles with the tools it is connected to", "The first run of a workspace, with ideas made for it"],
  examples: [{ title: "Starter Prompts", controls: ["Loading ideas", "Assistant offline"], registry: ["starter-prompts", "button"] }],
  registry: ["starter-prompts"],
  props: [
    {
      rows: [
        { name: "greeting / description", type: "ReactNode", description: "The heading the section is named by, and one line under it." },
        { name: "prompts", type: "StarterPrompt[]", default: "required", description: "{ id, group, title, detail?, prompt, reads? }. title is what the card says, prompt is the whole request it puts in the box; reads names a tool the idea uses and shows as a tag." },
        { name: "groups", type: "StarterGroup[]", default: "required", description: "{ id, label, icon? } in tab order. All comes first; a group with no ideas has no tab." },
        { name: "defaultGroup", type: "string", default: "\"all\"", description: "The tab open first." },
        { name: "count", type: "number", default: "3", description: "Ideas on screen at once. The slots keep their size, so paging and switching tabs never move the message box. More ideas pages through the open tab and wraps." },
        { name: "loading", type: "boolean", default: "false", description: "Placeholder slots of the same size while the ideas load." },
        { name: "value / defaultValue / onValueChange", type: "string", description: "The message box text, controlled or not. A picked idea goes through onValueChange too." },
        { name: "onPick", type: "(prompt) => void", description: "After an idea has filled the box and the box has focus." },
        {
          name: "onSend",
          type: "(text, { idea?, signal }) => Promise<unknown> | undefined",
          description: "Delivers the text. idea is the picked idea while the text is still exactly its request. Reject with an Error to show its message and Try again; signal aborts on Stop, Escape or unmount. Leave it out and sending is only acted out, and the status line says so.",
        },
        { name: "placeholder / allLabel", type: "string", default: "\"Write a request, or start from an idea\" / \"All\"", description: "The box's placeholder and the first tab's name." },
      ],
    },
  ],
  handles: [
    "Ideas sit in fixed slots: changing tab or paging fades each slot's new content in, 40 ms apart, while the slot itself and its focus stay put",
    "Picking an idea writes its full request into the box and puts the caret after it, so the person edits before sending",
    "Send turns into Stop in the same place while the send is under way; Escape in the box stops it and keeps the text",
    "A failed send keeps the text and shows the reason with Try again, which hands focus to the box as it leaves",
    "Container-sized: three slots in a row from 560 px of its own width, one column below; More ideas becomes an icon under 440 px",
  ],
  states: [
    { state: "Ideas", moves: "Each slot fades in with a 2 px rise, staggered", timing: "220 ms, 40 ms apart" },
    { state: "Loading", moves: "Placeholder slots breathe", timing: "CSS pulse" },
    { state: "Sending", moves: "Send becomes Stop; status line says Esc stops", timing: "instant" },
    { state: "Sent / failed", moves: "A check with Sent, or the reason with Try again", timing: "instant" },
    { state: "Reduced motion", moves: "No fades or pulse; every state stays", timing: "none" },
  ],
  worksWith: [
    { slug: "chat-composer", title: "Chat Composer", note: "A full message box with attachments, models and modes once the chat is under way." },
    { slug: "magnet-chips", title: "Magnet Chips", note: "Playful one-line suggestions that fly into an input." },
    { slug: "template-agent-home", title: "Agent Home", note: "A whole start page with agents, previous chats and apps." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The section is named by the greeting. Tabs are a tablist with arrow keys; the ideas are buttons named by title, the tool they read and their group.",
        "A polite status line says what happened after each action: the box was filled, more ideas, sending, sent (and that a sample sent nothing), stopped, or the failure.",
        "The round button is named Send, and Stop while a send is under way. Sent and failed pair an icon with words, never colour alone.",
      ],
    },
  ],
  whenToUse: ["A chat or agent with no messages yet, to get the first request written.", "Onboarding a workspace with a handful of requests made for it."],
  whenNotToUse: ["Suggestions during a conversation: use follow-up chips in the thread.", "Searching commands and pages: use [Command Menu](/docs/command-menu).", "A full start page with agents and history: use [Agent Home](/docs/template-agent-home)."],
};

export default meta;
