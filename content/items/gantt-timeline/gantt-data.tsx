import type { GanttGroup, GanttItem, GanttOwner } from "@/components/ui/some-uiux/blocks/gantt/gantt-timeline";

const av = (name: string) => `/demo/workspace/avatars/${name}.svg`;

/** Neutral monogram for an agent that has no provider logo in the icon set. */
const Monogram = ({ text }: { text: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="2.5" y="2.5" width="19" height="19" rx="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
    <text x="12" y="15.4" textAnchor="middle" fontFamily="ui-sans-serif,system-ui,sans-serif" fontSize="9.5" fontWeight="700" fill="currentColor">
      {text}
    </text>
  </svg>
);

const mara: GanttOwner = { name: "Mara Lind", src: av("mara-lind") };
const ines: GanttOwner = { name: "Ines Duarte", src: av("ines-duarte") };
const sam: GanttOwner = { name: "Sam Okafor", src: av("sam-okafor") };
const theo: GanttOwner = { name: "Theo Park", src: av("theo-park") };
const comet: GanttOwner = { name: "Comet · Research", kind: "agent", icon: <Monogram text="Co" /> };
const nova: GanttOwner = { name: "Nova · Ops", kind: "agent", model: "Nova" };
const atlas: GanttOwner = { name: "Atlas · Writer", kind: "agent", model: "Atlas" };

export const RANGE = { start: "2027-01-04", end: "2027-02-28" };
export const TODAY = "2027-01-21";

export const GROUPS: GanttGroup[] = [
  { id: "discovery", title: "Discovery and design", icon: "🧭" },
  { id: "build", title: "Build and launch", icon: "🛠️" },
];

export const ITEMS: GanttItem[] = [
  { id: "LRK-081", title: "Customer interviews", group: "discovery", icon: "🔍", start: "2027-01-04", end: "2027-01-13", status: "done", owner: mara },
  { id: "LRK-082", title: "Pricing research", group: "discovery", icon: "🔍", start: "2027-01-06", end: "2027-01-12", status: "done", owner: comet },
  { id: "LRK-083", title: "Information architecture", group: "discovery", icon: "✏️", start: "2027-01-12", end: "2027-01-19", status: "waiting", owner: ines },
  { id: "LRK-084", title: "Wireframes", group: "discovery", icon: "✏️", start: "2027-01-18", end: "2027-01-29", status: "in_progress", progress: 0.35, owner: mara },
  { id: "LRK-085", title: "Usage data pull", group: "discovery", icon: "📊", start: "2027-01-19", end: "2027-01-23", status: "running", progress: 0.62, owner: nova },
  { id: "LRK-086", title: "Design review", group: "discovery", icon: "👀", start: "2027-02-01", end: "2027-02-02", status: "planned", deps: ["LRK-084"] },
  { id: "LRK-087", title: "API contract", group: "build", icon: "📦", start: "2027-01-22", end: "2027-01-29", status: "planned", owner: sam, deps: ["LRK-083"] },
  { id: "LRK-088", title: "Onboarding flow", group: "build", icon: "✏️", start: "2027-02-03", end: "2027-02-12", status: "planned", owner: mara, deps: ["LRK-086"] },
  { id: "LRK-089", title: "Billing integration", group: "build", icon: "📦", start: "2027-01-30", end: "2027-02-13", status: "planned", owner: theo, deps: ["LRK-087"] },
  { id: "LRK-090", title: "Data migration", group: "build", icon: "📊", start: "2027-02-08", end: "2027-02-14", status: "planned", owner: nova },
  { id: "LRK-091", title: "QA pass", group: "build", icon: "🧪", start: "2027-02-17", end: "2027-02-23", status: "planned", owner: ines, deps: ["LRK-089"] },
  { id: "LRK-092", title: "Release notes", group: "build", icon: "📝", start: "2027-02-19", end: "2027-02-23", status: "planned", owner: atlas },
  { id: "LRK-093", title: "Launch", group: "build", icon: "🚀", start: "2027-02-25", end: "2027-02-25", milestone: true, deps: ["LRK-091"] },
];
