import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-team-directory",
  title: "Team Directory",
  description:
    "An internal people directory on the App Shell for a company spread over time zones: each hub's local clock and who is on shift, cards by hub or a sortable table, a profile that shows how much your shifts overlap, reporting lines where dropping a card on someone makes them the lead, and leave requests to approve.",
  section: "Templates",
  category: "Admin apps",
  usedFor: ["Company people directory", "Who is working right now across hubs", "Editable reporting lines", "Leave approvals for a lead", "Intranet starting point"],
  examples: [{ title: "Team Directory", controls: [], registry: ["template-team-directory"] }],
  registry: ["template-team-directory"],
  props: [
    {
      rows: [
        { name: "defaultPeople / defaultLeave", type: "Person[] / Leave[]", default: "a wind-energy co-op", description: "People with title, crew, hub, lead, contact, start date and skills, and leave with kind, inclusive dates, a note and a state (requested, approved, declined)." },
        { name: "onLeadChange", type: "(personId, leadId) => void", description: "Someone's lead changed: a card was dropped on a new lead, or Led by was changed in their profile. The field never offers anyone below them, so the chart cannot loop." },
        { name: "onLeaveDecision", type: '(request, "approved" | "declined") => void', description: "A request was decided on the Leave page." },
        { name: "viewerId", type: "string", default: '"rosa"', description: "The person looking: shift overlap in profiles is measured against their hub." },
        { name: "defaultPage", type: '"people" | "org" | "leave"', default: '"people"', description: "The page it opens on." },
        { name: "now", type: "Date", default: "the sample's Wednesday", description: "A pinned clock for clocks, shifts and leave. Pass new Date() for a live directory." },
        { name: "layout", type: '"page" | "fill"', default: '"page"', description: "page: the window scrolls and the sidebar and topbar stick. fill: fills its parent and the main column scrolls." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a preview inside another page: no second main landmark, and unique landmark names." },
        { name: "Data", type: "team-directory-data.ts", description: "HUBS (zone and shift hours), CREWS, PEOPLE and LEAVE for a fictional co-op with hubs on three continents. Replace them, and setLead and decide in team-directory.tsx, with calls to your HR or identity API." },
      ],
    },
  ],
  handles: [
    "Puts every hub's local time and its on-shift count at the top of People and in the sidebar; picking a hub narrows the list, and each person reads as on shift, off shift with the hour they are back, on leave until a date, or joining on a date, always as words with a glyph.",
    "Searches names, titles, crews, hubs and skills as you type (slash jumps to the field, Escape clears it, Down moves into the results), with a crew filter, a count that updates for screen readers and an empty state that clears everything.",
    "Shows cards grouped by hub with one tab stop and arrow keys that follow the layout, or a table sorted by name, crew, hub, status or start date that drops columns as the width shrinks.",
    "Opens a profile sheet with Copy address and Call, a UTC line of both shifts and how many hours they share, Led by, start date, skills and upcoming time away.",
    "Draws reporting lines from the lead field. Drag a card onto someone else to change the lead (cards that would make a loop dim and refuse the drop); a touch needs a short hold first. Every change has Undo.",
    "Lists leave waiting for an OK with any clash inside the same crew, a five-week strip of who is away, and the approved list; approving or declining hands focus to the next request.",
  ],
  states: [
    { state: "Drag on Reporting lines", moves: "The card follows the pointer with a slight tilt; possible leads light up, the rest dim", timing: "follows the pointer" },
    { state: "Open a profile", moves: "The sheet slides in from the right", timing: "Sheet" },
    { state: "Approve, decline, change a lead", moves: "The card leaves or moves, a toast rises with Undo", timing: "180ms, ease out" },
    { state: "Reduced motion", moves: "No tilt; everything else changes at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "app-shell", title: "App Shell", note: "Sidebar with pages, counts and hub clocks, topbar and account menu." },
    { slug: "sheet", title: "Sheet", note: "The profile." },
    { slug: "segmented-control", title: "Segmented Control", note: "Cards or Table." },
    { slug: "template-users-admin", title: "Users Admin", note: "Roles, seats and the audit log for the same people." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Hub filters are toggle buttons named with their local time and on-shift count. The card grid takes a single Tab; inside it the arrows follow the rows and columns on screen, Home and End go to the first and last person, and Enter shows their profile. Table headers are buttons with aria-sort.",
        "On Reporting lines the keyboard path is Led by in the profile. When approving or declining removes a request, focus moves to the next request or the list heading, and the toasts say what changed.",
      ],
    },
  ],
  whenToUse: [
    "A company directory where people need to know who is around now, who leads whom and who is away soon.",
    "A starting point for an intranet or HR tool with editable reporting lines and leave approvals.",
  ],
  whenNotToUse: [
    "Managing access, roles and seats: use [Users Admin](/docs/template-users-admin).",
    "Showing your team on a marketing page: use [Team Grid](/docs/team-grid).",
  ],
};

export default meta;
