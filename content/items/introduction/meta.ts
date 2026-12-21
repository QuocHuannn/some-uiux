import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "introduction",
  title: "Introduction",
  description: "some-uiux is your agent’s UI kit: React components, blocks and templates for the sites you build with a coding agent, from landing pages, dashboards, stores and docs sites to AI apps. It goes deepest on AI, with live agent views, chat, tool calls and reviews, plus marketing and content sections, illustrations, backgrounds and text effects.",
  section: "Docs",
  category: "",
  usedFor: [],
  examples: [],
  registry: [],
  props: [],
  handles: [],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "What is in it",
      paragraphs: [
        "Components are the building pieces, from buttons and forms to overlays and data display. Blocks are larger: they show what agents are doing, or make up whole screens and sections.",
        "Every item is open source (MIT) on [GitHub](https://github.com/QuocHuannn/some-uiux).",
        "- Actions8 components",
        "- Forms18 components",
        "- Overlays12 components",
        "- Navigation4 components",
        "- Data display22 components",
        "- Feedback6 components",
        "- Effects5 components",
        "- Text Animation8 components",
        "- Agents21 blocks",
        "- Runs & traces15 blocks",
        "- Review12 blocks",
        "- Operations17 blocks",
        "- Analytics & Maps14 blocks",
        "- Chat20 blocks",
        "- CRM11 blocks",
        "- Workspace22 blocks",
        "- Account & Settings6 blocks",
        "- Layout7 blocks",
        "- Marketing26 blocks",
        "- Content10 blocks",
        "- Education8 blocks",
        "- Illustrations16 blocks",
        "- Backgrounds11 blocks",
        "316 pages in all. The counts come from the docs themselves, so they stay current."
      ]
    },
    {
      title: "How it works",
      paragraphs: [
        "some-uiux is a **shadcn registry**, not a package you depend on. The shadcn CLI copies each item into your project as source, so you own the code and can change anything. Items bring what they need: adding `agent-lanes` also adds `button`, the core types and the icons.",
        "Everything is styled with Tailwind CSS v4 and the shadcn/ui theme tokens, so it follows your colours and dark mode. Live views read one small event store, the [run store](/docs/run), so they stay in step with each other."
      ]
    },
    {
      title: "Free and open source",
      paragraphs: [
        "Every component, block, template and flow is free and open source under the MIT licence. Use them in any project, commercial ones included.",
        "[Install some-uiux](/docs/installation)[Components](/docs/group/components)[Blocks](/docs/group/blocks)"
      ]
    }
  ],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
