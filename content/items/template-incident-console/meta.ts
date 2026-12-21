import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-incident-console",
  title: "Incident Console",
  description:
    "An on-call console for a night when things break: incidents as dense rows grouped Investigating, Mitigated and Resolved, with severity marks, search, severity and service filters and a status switch with counts. Choosing a row shows it in an inspector beside the list, which you can resize, or in a bottom sheet on a phone; there you move the incident on, raise its severity, take command and post updates to its timeline. Declare incident files a new one with you in command.",
  section: "Templates",
  category: "Admin apps",
  usedFor: ["On-call and incident response tools", "Status and outage triage for an ops team", "Alert queues with an owner per alert", "Internal consoles where rows beat cards", "Postmortem timelines while the incident is live"],
  examples: [{ title: "Incident Console", controls: [], registry: ["template-incident-console"] }],
  registry: ["template-incident-console"],
  props: [
    {
      rows: [
        { name: "incidents", type: "Incident[]", default: "a made-up night on a video platform", description: "Each with id, title, service, severity (1 to 3), status, commander (or null), start time, a one-line impact and its timeline." },
        { name: "defaultSelectedId", type: "string", default: "the first incident", description: "The incident open in the inspector at first." },
        { name: "onIncidentChange", type: "(id, patch) => void", description: "Writes a change of status, severity or commander, a new timeline line, or a declared incident to your backend. The console keeps its own copy either way." },
        { name: "layout", type: "\"page\" | \"fill\"", default: "\"page\"", description: "page: fills the window. fill: fills its parent. The list and the inspector scroll on their own in both." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a console inside another page: no main landmark of its own, and unique landmark names." },
        { name: "Data", type: "incident-console-data.ts", description: "INCIDENTS, SERVICES, ME and NOW (the demo clock), plus the status rules. Replace them with yours." },
      ],
    },
  ],
  handles: [
    "Groups incidents by status under sticky group headings with counts, most severe first and then the newest; each row shows the severity, title, id, service and impact, and from wider widths the status, the commander and how long it has run.",
    "Narrows the list by words (title, id, service, impact or person), by any mix of SEV 1, 2 and 3, by service, and by status, with a count of what is shown and Clear filters when nothing is left.",
    "Moves between rows with the arrow keys, Home and End; on a wide screen the inspector follows, on a phone Enter opens the row in a bottom sheet.",
    "Shows the selected incident beside the list from 64rem of the console's width, resizable by drag or with the arrow keys on the divider (320 to 520px), mirrored in right-to-left pages.",
    "Moves an incident on (Mark mitigated, Resolve, Reopen), raises its severity one step, hands command to you and posts updates, each as a line in the timeline with a toast.",
    "Keeps an incident open in the inspector when a status change moves it out of the filtered list, so nothing disappears mid-read; closing the phone sheet then puts focus on the search box instead of the page.",
    "Never drops focus: Take command and the last Raise hand it to the main action, Post update keeps it in the update box.",
    "Declares a new incident from a sheet with checks on title and impact; it opens selected, with filters cleared so it is in view.",
  ],
  states: [
    { state: "First render", moves: "Nothing moves; the list and inspector paint as they are", timing: "none" },
    { state: "Change an incident", moves: "The row moves to its group, the counts and the timeline update at once; a toast confirms", timing: "none" },
    { state: "Phone: open a row", moves: "The details rise in a bottom sheet, which drags down to close", timing: "280ms, ease out" },
    { state: "Reduced motion", moves: "Sheets fade instead of sliding", timing: "0ms" },
  ],
  worksWith: [
    { slug: "sheet", title: "Sheet", note: "The phone inspector and Declare incident." },
    { slug: "segmented-control", title: "Segmented Control", note: "The status switch and the severity picker." },
    { slug: "badge", title: "Badge", note: "Statuses." },
    { slug: "toast", title: "Toast", note: "Confirms each change." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each row is a button, marked as current when it is the open incident, and the group headings are real headings, so a screen reader can jump between Investigating, Mitigated and Resolved. Severity is a word with a dot and status a word in a badge, so nothing relies on colour.",
        "The divider is a focusable separator with its width as a value. The result count is a status line, read out when the filters change.",
      ],
    },
  ],
  whenToUse: ["An ops or on-call team working through incidents that need an owner, a severity and a record of what happened.", "Any queue that is scanned in volume, where a row per item and a details panel beat a grid of cards."],
  whenNotToUse: [
    "Customer tickets answered by people and AI agents: use [Support Ops](/docs/template-support-ops).",
    "Watching agent runs and their traces: use [Agent Ops](/docs/template-agent-ops).",
  ],
};

export default meta;
