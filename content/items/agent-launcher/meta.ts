import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-launcher",
  title: "Agent Launcher",
  description: "A launcher for one agent: a dark glass composer centred over a picture, with profile and model menus, and skill chips underneath that put their command in the box.",
  section: "Blocks",
  category: "Agents",
  usedFor: [
    "First screen of an agent",
    "On-call and ops tools",
    "Launch and social frames",
    "Skill-first products",
    "Over a photo or art"
  ],
  examples: [
    {
      title: "Agent Launcher",
      controls: [],
      registry: [
        "agent-launcher"
      ],
    }
  ],
  registry: [
    "agent-launcher"
  ],
  props: [
    {
      rows: [
        {
          name: "background",
          type: "ReactNode",
          default: "a wash",
          description: "The picture behind the card. Fills the block."
        },
        {
          name: "controls",
          type: "\"above\" | \"toolbar\"",
          default: "\"above\"",
          description: "Where the attach and dictation buttons sit: bare icons above the card, or inside the composer's toolbar next to the menus."
        },
        {
          name: "bleed",
          type: "boolean",
          default: "false",
          description: "The card runs off the right edge, its actions padded back inside, and the group starts about 30% in. Ignored under 480px. The default keeps the card whole inside the block."
        },
        {
          name: "identity",
          type: "{ name, role?, avatar? }",
          default: "Assistant; for the sample, an on-call agent",
          description: "Who the card speaks as: the avatar (or your own `avatarNode`) and \"Name: role\" on top, and the name in the placeholder."
        },
        {
          name: "agents / defaultAgent",
          type: "ComposerAgent[] / string",
          default: "SRE, Release, Support",
          description: "Profiles in the \"Agent:\" menu."
        },
        {
          name: "models / defaultModel / effort",
          type: "ComposerModel[] / string / string",
          default: "for the sample, Deep, Balanced, Quick / - / \"High\"",
          description: "The model menu. The effort shows in brackets after the name."
        },
        {
          name: "skills",
          type: "ComposerSkill[]",
          default: "eight ops commands",
          description: "Chips under the card. A press puts \"/id \" in the box."
        },
        {
          name: "onSubmit / onAttach / onDictate",
          type: "callbacks",
          description: "Send, the + and dictation: above the card, or in the toolbar with `controls=\"toolbar\"`."
        },
        {
          name: "edge",
          type: "ReactNode",
          description: "A layer along the card's bottom edge, under the toolbar, such as VoiceDots for what the agent is doing. Adds no height."
        },
        {
          name: "value / onValueChange",
          type: "string / (value) => void",
          description: "The text in the box, controlled, e.g. to put a sent ask back after its answer closes. Left out, the launcher keeps it and clears it on send."
        },
        { name: "Sample data", type: "-", description: "The sample shows only while none of identity, agents, models or skills is given. Pass one, and what is missing is left out." },
      ]
    }
  ],
  handles: [
    "Puts the agent's name and role on a dark glass card, centred over the picture.",
    "Lets a person switch between agent profiles and models from two menus under a hairline, with the effort next to the model.",
    "Turns the skills a person runs most into chips that put the command in the box, replacing a command already typed, and wraps them in even rows with no stray chip on the last line.",
    "Sits on any background you pass in, centres the group in the block, keeps the icons, card text, label and chips on one left edge, and fits whole at every width with no overflow.",
    "Leaves sending to your code: onSubmit gets the text, the model and the profile."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The card paints as it is",
      timing: "none"
    },
    {
      state: "Press a chip",
      moves: "The command lands in the box and the box takes focus",
      timing: "120ms, ease out"
    },
    {
      state: "Switch agent or model",
      moves: "The label cross-fades to the new name",
      timing: "180ms, ease out"
    },
    {
      state: "Narrow",
      moves: "The card keeps its corners and the same inset left and right",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Labels change at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "chat-composer",
      title: "Chat Composer",
      note: "The card is one, with agents, effort and skills turned on."
    },
    {
      slug: "dither-field",
      title: "Dither Field",
      note: "A background for the picture."
    },
    {
      slug: "activity-stack",
      title: "Activity Stack",
      note: "What is running once the first message is sent."
    }
  ],
  notes: [],
  whenToUse: [
    "The first screen of an agent product: one box, a few profiles and the skills people run most, over a picture.",
    "A social or launch frame that shows the composer as the hero."
  ],
  whenNotToUse: [
    "The composer inside a chat thread: use [Chat Composer](/docs/chat-composer).",
    "A list of everything running: use [Activity Stack](/docs/activity-stack)."
  ]
};

export default meta;
