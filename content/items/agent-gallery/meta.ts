import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-gallery",
  title: "Agent Gallery",
  description:
    "A catalog of ready-made AI agents that people can install right from the card. Narrow it by team or by searching for an agent, an app or a model, look at a short sample run, then install: choose a workspace, see what each app will be allowed to do, and watch the apps connect one by one until the card turns into a check. Every card keeps the same height through every step, so the grid stays still while someone installs.",
  section: "Blocks",
  category: "Agents",
  usedFor: ["An agents or integrations page", "Onboarding that suggests agents for a team", "A marketplace teaser on a dashboard", "Showing exactly what access an agent asks for before it is installed"],
  examples: [
    { title: "Agent Gallery", controls: ["Demo", "Reset installs"], registry: ["agent-gallery", "button"] },
    { title: "Real installs", controls: ["Next install", "Needs approval Succeeds", "Last callback"], registry: ["agent-gallery", "segmented-control"] },
  ],
  registry: ["agent-gallery"],
  props: [
    {
      rows: [
        { name: "agents", type: "AgentTemplate[]", default: "sampleAgents (14 agents)", description: "AgentTemplate objects: id, name, job, category, model, rating, installs, an apps list (each with a name, an optional mark and a scope) and an optional preview. job is one sentence of about 60 characters; scope is the permission in plain words; preview holds up to three steps of a sample run (without it the card has no Preview)." },
        { name: "categories", type: "string[]", default: "Recruiting, Finance, Customer care, Facilities", description: "Team segments, after an All segment. Agents show under the one that matches their category." },
        { name: "category / defaultCategory / onCategoryChange", type: "string", default: '"all"', description: "The selected team; onCategoryChange runs for segment picks and for the jump offered when a search comes up empty." },
        { name: "query / defaultQuery / onQueryChange", type: "string", default: '""', description: "Search text; matches the name, job, app names and model inside the selected team. Escape in the field clears it." },
        { name: "workspaces", type: "{ id, name, detail? }[]", default: "two sample workspaces", description: "Listed on the first install step; given just one, the card goes straight to the access step. Past two, the list scrolls." },
        { name: "installed / defaultInstalled / onInstalledChange", type: "string[]", default: "[]", description: "Which agents are already in place; their cards carry a check and offer Open where Install would be." },
        { name: "onInstall", type: "(agent, workspace, signal) => Promise<void>", description: "The real install, run once the apps are connected. A rejected promise puts its Error message on the card next to Try again. Cancel, Escape and unmounting all abort the signal. Without it the card simulates a 1.2s install and says so." },
        { name: "onPreview", type: "(agent) => void", description: "A card opened its sample run, for analytics." },
        { name: "onOpen", type: "(agent) => void", description: "Open on an installed card, for example its settings page." },
        { name: "title / description", type: "string", default: '"Agent library"', description: "Heading and the line under it; an empty description hides the line." },
        { name: "className", type: "string", description: "On the root section, up to 760px wide." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of agents, categories or workspaces is given. Pass one, and what is missing is left out. Categories then come from the agents, and without workspaces onInstall gets one with an empty id and name." },
      ],
    },
  ],
  handles: [
    "Filtering glides the remaining cards to their new cells and fades new ones in; the team highlight slides between segments",
    "Every step shares one fixed-height card: the old step fades out in 100ms and the new one fades in over 160ms with a 2px rise",
    "Preview and Install rise in on hover or when anything inside the card has focus, and stay visible on touch screens",
    "Allow and install connects the apps one by one, 340ms apart, each turning from a spinner into a check, while the button keeps its width",
    "A failed install shows the reason on the card with Try again; Cancel and Escape abort the install at any point",
    "An empty search inside a team offers the team where the matches are",
  ],
  states: [
    { state: "Browsing", moves: "Cards glide to new cells when the filter changes", timing: "glide 410ms, 200ms fade in" },
    { state: "Preview", moves: "Three steps of a sample run in place", timing: "100ms out, 160ms in" },
    { state: "Workspace", moves: "Radio list, scrolls past two", timing: "100ms out, 160ms in" },
    { state: "Grant", moves: "Each app shows its access; Allow connects them in turn", timing: "340ms apart" },
    { state: "Installed", moves: "Check pops in; Open", timing: "180ms" },
    { state: "Could not install", moves: "Reason and Try again", timing: "160ms" },
    { state: "Reduced motion", moves: "No glide, fades or staggers; apps connect at once; every state and message stays", timing: "0ms" },
  ],
  worksWith: [
    { slug: "agent-card", title: "Agent Card", note: "The full card of one remote agent you connect to." },
    { slug: "permission-request", title: "Permission Request", note: "A single access request outside the catalog." },
    { slug: "integrations-directory", title: "Integrations Directory", note: "Plain app connections without an agent on top." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The root is a labelled section, the teams are a radio group with arrow keys, and every card is an article carrying its agent's name. App glyphs stay silent; a hidden sentence lists the apps instead (Connects to Mail, Calendar and Hiring board); the rating and installs are read in full words.",
        "When a person moves to a new step, focus goes to that step's main control (the chosen workspace, Allow and install, Try again or Open); going back puts it on Install or Open. The leaving step is inert. Escape anywhere in a card returns it to the summary, cancelling an install that is connecting. Focus never moves if it has left the card.",
        "A polite region announces result counts after typing settles, connecting, failures and finished installs, and says when an install was only simulated. Connected apps show a check and failures an icon with words, so no state relies on colour.",
      ],
    },
  ],
  whenToUse: ["People browse and install ready-made agents for their team.", "An install flow where the access each app gets has to be clear before anything is connected."],
  whenNotToUse: [
    "Setting up one agent's prompt, tools or schedule: use [Agent Builder](/docs/agent-builder).",
    "Connecting one remote agent from its published card: use [Agent Card](/docs/agent-card).",
    "A catalog of hundreds that needs pages, sort orders and filters: build a dedicated list page.",
  ],
};

export default meta;
