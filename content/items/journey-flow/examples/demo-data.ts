import type { JourneyLink, JourneyNode, JourneySegment, JourneyStage } from "@/components/ui/some-uiux/journey-flow/journey-flow";

// An invented course-building tool's November trials, from the first visit to a subscription.
export const STAGES: JourneyStage[] = [
  { id: "visit", label: "Visit" },
  { id: "trial", label: "Trial" },
  { id: "build", label: "First course" },
  { id: "team", label: "Team" },
  { id: "outcome", label: "Outcome" },
];

export const NODES: JourneyNode[] = [
  { id: "landing", label: "Landed", stage: "visit" },
  { id: "trial", label: "Started a trial", stage: "trial" },
  { id: "left", label: "Left", stage: "trial", kind: "drop" },
  { id: "built", label: "Published", stage: "build" },
  { id: "stuck", label: "Stuck in setup", stage: "build", kind: "drop" },
  { id: "invited", label: "Invited others", stage: "team" },
  { id: "solo", label: "Worked alone", stage: "team" },
  { id: "subscribed", label: "Subscribed", stage: "outcome", kind: "goal" },
  { id: "lapsed", label: "Lapsed", stage: "outcome", kind: "drop" },
];

type Rates = { visits: number; trial: number; build: number; invite: number; subInvited: number; subSolo: number };
const SOURCES: Record<string, Rates> = {
  search: { visits: 9_410, trial: 0.31, build: 0.72, invite: 0.44, subInvited: 0.52, subSolo: 0.19 },
  partners: { visits: 2_280, trial: 0.48, build: 0.81, invite: 0.58, subInvited: 0.61, subSolo: 0.27 },
  social: { visits: 5_130, trial: 0.19, build: 0.63, invite: 0.31, subInvited: 0.39, subSolo: 0.12 },
};

function flows(r: Rates): Record<string, number> {
  const trial = Math.round(r.visits * r.trial);
  const built = Math.round(trial * r.build);
  const invited = Math.round(built * r.invite);
  const solo = built - invited;
  const subI = Math.round(invited * r.subInvited);
  const subS = Math.round(solo * r.subSolo);
  return { "landing>trial": trial, "landing>left": r.visits - trial, "trial>built": built, "trial>stuck": trial - built, "built>invited": invited, "built>solo": solo, "invited>subscribed": subI, "invited>lapsed": invited - subI, "solo>subscribed": subS, "solo>lapsed": solo - subS };
}

const bySource = Object.fromEntries(Object.entries(SOURCES).map(([k, r]) => [k, flows(r)]));
const keys = Object.keys(bySource.search!);

export const SEGMENTS: JourneySegment[] = [
  { id: "all", label: "All sources" },
  { id: "search", label: "Search" },
  { id: "partners", label: "Partners" },
  { id: "social", label: "Social" },
];

export const LINKS: JourneyLink[] = keys.map((key) => {
  const [source, target] = key.split(">") as [string, string];
  const values: Record<string, number> = { all: 0 };
  for (const [src, f] of Object.entries(bySource)) {
    values[src] = f[key]!;
    values.all! += f[key]!;
  }
  return { source, target, values };
});
