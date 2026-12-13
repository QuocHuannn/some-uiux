import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "web-preview",
  title: "Web Preview",
  description: "A live preview of the app an agent is building: an address bar with back, forward and reload, a loading bar, desktop, tablet and phone widths, open in a new tab, and a console that counts errors and warnings.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Show the app an agent is building", "Check a page at phone and tablet width", "Watch the page's console errors", "Navigate the preview from the agent"],
  examples: [
    { title: "Web Preview", controls: [], registry: ["web-preview"] },
    { title: "Starting the dev server", controls: [], registry: ["web-preview"] },
  ],
  registry: ["web-preview"],
  props: [
    {
      rows: [
        { name: "url / defaultUrl / onNavigate", type: "string / string / (url) => void", description: "The address shown. Typing an address and Enter, Back and Forward call onNavigate; load the new page into src or srcDoc. An agent can change url and history records it." },
        { name: "src / srcDoc", type: "string", default: "the url", description: "What the frame loads: a URL, or a whole HTML document." },
        { name: "sandbox", type: "string", default: "\"allow-scripts allow-forms allow-popups\"", description: "The frame's sandbox. Add allow-same-origin only for pages you trust." },
        { name: "title", type: "string", default: "\"Preview\"", description: "The frame's and the section's accessible name." },
        { name: "logs / onClearLogs / defaultConsoleOpen", type: "ConsoleEntry[] / () => void / boolean", description: "{ id?, level: \"log\" | \"info\" | \"warn\" | \"error\", message, at?, source? }. Your app collects them (postMessage, a dev server); the header counts errors and warnings." },
        { name: "device / defaultDevice / onDeviceChange", type: "\"desktop\" | \"tablet\" | \"phone\"", default: "\"desktop\"", description: "Full width, 768 px or 390 px, centred, scrolling sideways in narrow cards." },
        { name: "onReload", type: "() => void", description: "Reload remounts the frame; Enter on the same address reloads too." },
        { name: "height", type: "number", default: "420", description: "Frame height in px." },
        { name: "overlay", type: "ReactNode", description: "Covers the frame, e.g. \"Starting the dev server…\"." },
      ],
    },
  ],
  handles: [
    "Keeps a history of the addresses it showed, typed or set by the agent, with Back and Forward disabled at the ends.",
    "Selects the address on focus, adds https:// (http:// for localhost) to a bare host on Enter, and puts the current address back on Escape or blur.",
    "Shows a lock for https, a loading bar until the frame loads, and Open in a new tab for http and https addresses.",
    "Switches between desktop, tablet and phone widths with a short width transition.",
    "Folds a console under the frame with each line's level as an icon and a spoken word, its source, a Clear button, and error and warning counts in the bar.",
  ],
  states: [
    { state: "Loading", moves: "A bar sweeps along the top edge", timing: "1.1 s loop until the frame loads; a still bar with reduced motion" },
    { state: "Width change", moves: "Frame width eases to the device width", timing: "slow; instant with reduced motion" },
  ],
  worksWith: [
    { slug: "agent-terminal", title: "Agent Terminal", note: "The dev server's output." },
    { slug: "artifact-canvas", title: "Artifact Canvas", note: "A generated document rather than a running app." },
  ],
  notes: [
    {
      title: "Security",
      paragraphs: [
        "The frame is sandboxed without allow-same-origin by default, so the previewed page cannot read the host page, its cookies or its storage. Talk to it with postMessage and check the message's shape, as the examples do.",
      ],
    },
  ],
  whenToUse: ["The running app an agent builds or edits, next to its chat or terminal.", "Checking a page at phone width while it changes."],
  whenNotToUse: ["A static document or image the agent made: use [Artifact Canvas](/docs/artifact-canvas).", "A screenshot of an agent driving a browser: use [Computer Use Viewer](/docs/computer-use-viewer)."],
};

export default meta;
