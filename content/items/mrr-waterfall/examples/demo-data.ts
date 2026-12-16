import type { MrrAccount, MrrMoveKind, MrrMovement, MrrPeriod } from "@/components/ui/some-uiux/mrr-waterfall/mrr-waterfall";

type Month = { id: string; label: string; startLabel: string; endLabel: string; startAccounts: number; moves: Record<MrrMoveKind, { count: number; rest: number; accounts: [string, string, string, number][] }> };

// Invented accounts for an invented scheduling product; amounts are monthly recurring revenue in dollars.
const MONTHS: Month[] = [
  {
    id: "oct",
    label: "Oct",
    startLabel: "Oct 1",
    endLabel: "Oct 31",
    startAccounts: 1312,
    moves: {
      new: { count: 58, rest: 11_840, accounts: [["brightwater", "Brightwater Clinics", "Clinic plan, 14 sites", 3_900], ["juniper", "Juniper Ridge Schools", "Campus plan, annual", 2_650], ["quayside", "Quayside Labs", "Team plan, 60 seats", 1_180]] },
      expansion: { count: 41, rest: 6_210, accounts: [["pemberton", "Pemberton Dental Group", "Added 6 practices", 2_240], ["hollin", "Hollin Analytics", "Moved to Business", 1_460]] },
      reactivation: { count: 6, rest: 820, accounts: [["tinmouth", "Tinmouth Architects", "Back after 4 months", 640]] },
      contraction: { count: 19, rest: 2_310, accounts: [["cobalt", "Cobalt Mill Media", "Dropped 22 seats", 1_120]] },
      churn: { count: 27, rest: 5_160, accounts: [["redcliff", "Redcliff Insurance Partners", "Consolidated tools", 2_980], ["aldergrove", "Aldergrove Foods", "Budget freeze", 1_340]] },
    },
  },
  {
    id: "nov",
    label: "Nov",
    startLabel: "Nov 1",
    endLabel: "Nov 30",
    startAccounts: 1343,
    moves: {
      new: { count: 64, rest: 12_930, accounts: [["larchmont", "Larchmont Credit Union", "Branch plan, 22 sites", 4_400], ["saltmarsh", "Saltmarsh Robotics", "Team plan, 85 seats", 1_720], ["wexley", "Wexley Health", "Clinic plan, 6 sites", 1_560]] },
      expansion: { count: 48, rest: 7_480, accounts: [["marlow", "Marlow Freight Co.", "Added dispatch desks", 2_860], ["ferncastle", "Ferncastle Legal", "Moved to Business", 1_390]] },
      reactivation: { count: 4, rest: 540, accounts: [["stonebrook", "Stonebrook Veterinary", "Returned with 3 clinics", 910]] },
      contraction: { count: 22, rest: 2_740, accounts: [["ostrava", "Ostrava Tooling", "Annual to monthly", 1_480]] },
      churn: { count: 31, rest: 6_320, accounts: [["kettle", "Kettle & Pine Studio", "Closed the studio", 1_860], ["glenmore", "Glenmore Property Group", "Moved in-house", 2_410]] },
    },
  },
  {
    id: "dec",
    label: "Dec",
    startLabel: "Dec 1",
    endLabel: "Dec 31",
    startAccounts: 1358,
    moves: {
      new: { count: 49, rest: 9_870, accounts: [["harbourline", "Harbourline Ferries", "Fleet plan, annual", 5_200], ["millbrook", "Millbrook Orthopaedics", "Clinic plan, 9 sites", 2_380], ["oakhurst", "Oakhurst Tutoring", "Team plan, 30 seats", 690]] },
      expansion: { count: 37, rest: 5_640, accounts: [["brightwater", "Brightwater Clinics", "Added 5 sites", 1_420], ["quayside", "Quayside Labs", "Added 40 seats", 790]] },
      reactivation: { count: 7, rest: 1_060, accounts: [["aldergrove", "Aldergrove Foods", "Back after the freeze", 1_340]] },
      contraction: { count: 26, rest: 3_420, accounts: [["hollin", "Hollin Analytics", "Back to Team", 1_460], ["pemberton", "Pemberton Dental Group", "Closed 2 practices", 750]] },
      churn: { count: 35, rest: 7_480, accounts: [["vantry", "Vantry Logistics", "Acquired; parent tool chosen", 3_640], ["cobalt", "Cobalt Mill Media", "Wound down", 1_060]] },
    },
  },
];

const KINDS: MrrMoveKind[] = ["new", "expansion", "reactivation", "contraction", "churn"];

function movementsOf(m: Month, prefix = "", suffix = ""): MrrMovement[] {
  return KINDS.map((kind) => {
    const mv = m.moves[kind];
    const accounts: MrrAccount[] = mv.accounts.map(([id, name, detail, amount]) => ({ id: `${m.id}-${id}`, name, detail: `${prefix}${detail}${suffix}`, amount }));
    return { kind, count: mv.count, amount: accounts.reduce((s, a) => s + a.amount, mv.rest), accounts };
  });
}

const START = 296_480;

const months: MrrPeriod[] = [];
let level = START;
for (const m of MONTHS) {
  const movements = movementsOf(m);
  const p: MrrPeriod = { id: m.id, label: m.label, caption: `${m.startLabel.slice(0, 3)} 2026, every plan`, startLabel: m.startLabel, endLabel: m.endLabel, startMrr: level, startAccounts: m.startAccounts, movements };
  months.push(p);
  level = movements.reduce((s, mv) => s + (mv.kind === "contraction" || mv.kind === "churn" ? -mv.amount : mv.amount), level);
}

// The quarter adds the months up; its account lists say which month each move happened in.
const quarter: MrrPeriod = {
  id: "q4",
  label: "Q4",
  caption: "Fourth quarter 2026, every plan",
  startLabel: "Oct 1",
  endLabel: "Dec 31",
  startMrr: START,
  startAccounts: MONTHS[0]!.startAccounts,
  movements: KINDS.map((kind) => {
    const parts = MONTHS.map((m) => movementsOf(m, "", ` (${m.label})`).find((x) => x.kind === kind)!);
    return { kind, count: parts.reduce((s, p) => s + p.count, 0), amount: parts.reduce((s, p) => s + p.amount, 0), accounts: parts.flatMap((p) => p.accounts ?? []) };
  }),
};

export const PERIODS: MrrPeriod[] = [...months, quarter];
