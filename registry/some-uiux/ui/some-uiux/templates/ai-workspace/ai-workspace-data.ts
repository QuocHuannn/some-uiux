/**
 * ai-workspace-data: the one made-up company every AI workspace screen reads, so installed screens agree. Larchmere
 * Supply Co. sells route and billing software to 14 customers; four agents work beside eight people. Dated to
 * November 21, 2026 (TODAY), in US dollars.
 *
 * Contracts and invoices are the source of truth: ARR, what is owed, what is late, the monthly chart and every count
 * on the screens are worked out from them below. Replace the arrays (or the functions) with your own queries.
 */

export const TODAY = "2026-11-21";
export const COMPANY = { name: "Larchmere Supply", members: 8 };

/* ── People and agents ── */

export interface Person {
  id: string;
  name: string;
  role: string;
  email: string;
  /** A face from the demo set; without it the avatar shows initials. */
  face?: string;
}

export const PEOPLE: Person[] = [
  { id: "priya", name: "Priya Raman", role: "Founder", email: "priya@larchmere.example", face: "/demo/avatars/priya-raman.svg" },
  { id: "sana", name: "Sana Whitfield", role: "Account lead", email: "sana@larchmere.example", face: "/demo/avatars/sana-whitfield.svg" },
  { id: "ivo", name: "Ivo Brandt", role: "Data engineer", email: "ivo@larchmere.example", face: "/demo/avatars/ivo-brandt.svg" },
  { id: "leo", name: "Leo Duarte", role: "Customer success", email: "leo@larchmere.example", face: "/demo/avatars/leo-duarte.svg" },
  { id: "linh", name: "Linh Tran", role: "Finance", email: "linh@larchmere.example", face: "/demo/avatars/linh-tran.svg" },
  { id: "jonas", name: "Jonas Berg", role: "Sales", email: "jonas@larchmere.example", face: "/demo/avatars/jonas-berg.svg" },
  { id: "lena", name: "Lena Fischer", role: "Support", email: "lena@larchmere.example", face: "/demo/avatars/lena-fischer.svg" },
  { id: "aiko", name: "Aiko Tanaka", role: "Design", email: "aiko@larchmere.example", face: "/demo/avatars/aiko-tanaka.svg" },
];
export const ME = PEOPLE[0];
export const person = (id: string) => PEOPLE.find((p) => p.id === id) ?? PEOPLE[0];

export type AgentId = "ada" | "basil" | "cleo" | "rook";
export interface Agent {
  id: AgentId;
  name: string;
  /** "sales agent" in "I am Ada, your sales agent." */
  role: string;
  /** The mark's colour. */
  hue: string;
}

export const AGENTS: Agent[] = [
  { id: "ada", name: "Ada", role: "sales agent", hue: "#e0567a" },
  { id: "basil", name: "Basil", role: "finance agent", hue: "#2f9e6e" },
  { id: "cleo", name: "Cleo", role: "research agent", hue: "#4a7fe0" },
  { id: "rook", name: "Rook", role: "operations agent", hue: "#d0892c" },
];
export const agent = (id: AgentId) => AGENTS.find((a) => a.id === id)!;

/* ── Customers, contracts, leads ── */

export type Stage = "Customer" | "Renewal" | "At risk";

export interface Customer {
  id: string;
  name: string;
  /** Tile colour. */
  hue: string;
  industry: string;
  city: string;
  country: string;
  owner: string;
  employees: string;
  since: number;
  tags: string[];
  contact: { name: string; role: string; email: string };
  about: string;
}

export const CUSTOMERS: Customer[] = [
  { id: "ashgrove", name: "Ashgrove Builders", hue: "#5b5bd6", industry: "Construction", city: "Calgary", country: "Canada", owner: "sana", employees: "501-1000", since: 2023, tags: ["Construction", "Annual"], contact: { name: "Rowan Pike", role: "Operations Director", email: "rowan@ashgrove.example" }, about: "Site logistics for commercial builds across western Canada." },
  { id: "saltmarsh", name: "Saltmarsh Hotels", hue: "#c2457a", industry: "Hospitality", city: "Kyoto", country: "Japan", owner: "leo", employees: "501-1000", since: 2024, tags: ["Hospitality", "Annual"], contact: { name: "Mei Arata", role: "Head of Guest Services", email: "mei@saltmarsh.example" }, about: "Twelve boutique hotels; guest messaging and supplier billing." },
  { id: "kestrel-freight", name: "Kestrel Freight", hue: "#3b6fd4", industry: "Freight", city: "Gothenburg", country: "Sweden", owner: "sana", employees: "201-500", since: 2024, tags: ["Logistics", "Annual"], contact: { name: "Theo Lindqvist", role: "Finance Lead", email: "theo@kestrelfreight.example" }, about: "Freight and route planning across the Nordics." },
  { id: "tidewell", name: "Tidewell Labs", hue: "#1f9a9a", industry: "Software", city: "Oslo", country: "Norway", owner: "ivo", employees: "51-200", since: 2024, tags: ["Software", "Annual"], contact: { name: "Kari Holm", role: "CTO", email: "kari@tidewell.example" }, about: "Marine sensor software; reads our route data nightly." },
  { id: "ironleaf", name: "Ironleaf Tools", hue: "#6b7280", industry: "Manufacturing", city: "Monterrey", country: "Mexico", owner: "ivo", employees: "201-500", since: 2025, tags: ["Manufacturing"], contact: { name: "Lucía Garza", role: "Plant Controller", email: "lucia@ironleaf.example" }, about: "Hand tools; three plants and a distribution centre." },
  { id: "pinehollow", name: "Pinehollow Clinics", hue: "#3a8fd1", industry: "Healthcare", city: "Denver", country: "United States", owner: "sana", employees: "201-500", since: 2025, tags: ["Healthcare"], contact: { name: "Grace Odum", role: "Practice Manager", email: "grace@pinehollow.example" }, about: "Eight outpatient clinics; patient transport billing." },
  { id: "meridale", name: "Meridale Dental Group", hue: "#8a4fd6", industry: "Healthcare", city: "Madrid", country: "Spain", owner: "ivo", employees: "201-500", since: 2025, tags: ["Healthcare"], contact: { name: "Iker Sanz", role: "COO", email: "iker@meridale.example" }, about: "Dental practices in Spain and Portugal." },
  { id: "quayside", name: "Quayside Studio", hue: "#d4497a", industry: "Design", city: "Lisbon", country: "Portugal", owner: "sana", employees: "11-50", since: 2025, tags: ["Design", "Monthly"], contact: { name: "Rita Valente", role: "Studio Lead", email: "rita@quayside.example" }, about: "Exhibition design; ships crates to venues." },
  { id: "sunpeak", name: "Sunpeak Cycles", hue: "#c9861b", industry: "Retail", city: "Porto", country: "Portugal", owner: "ivo", employees: "51-200", since: 2025, tags: ["Retail"], contact: { name: "Duarte Neves", role: "Owner", email: "duarte@sunpeak.example" }, about: "Bike shops and a repair van fleet." },
  { id: "quarrystone", name: "Quarrystone Farms", hue: "#5c8f2e", industry: "Agriculture", city: "Ballarat", country: "Australia", owner: "leo", employees: "51-200", since: 2025, tags: ["Agriculture"], contact: { name: "Hamish Cole", role: "General Manager", email: "hamish@quarrystone.example" }, about: "Grain farms with their own trucks." },
  { id: "copperpot", name: "Copperpot Kitchens", hue: "#c2543a", industry: "Food", city: "Leeds", country: "United Kingdom", owner: "ivo", employees: "11-50", since: 2025, tags: ["Food"], contact: { name: "Nell Brooks", role: "Founder", email: "nell@copperpot.example" }, about: "Meal kits delivered across the north of England." },
  { id: "kestrel-dental", name: "Kestrel Dental", hue: "#2f9e6e", industry: "Healthcare", city: "Leeds", country: "United Kingdom", owner: "linh", employees: "11-50", since: 2026, tags: ["Healthcare", "Monthly"], contact: { name: "Asha Patel", role: "Practice Owner", email: "asha@kestreldental.example" }, about: "Two dental practices; recall reminders and billing." },
  { id: "brindle", name: "Brindle Print Co.", hue: "#7c6ad6", industry: "Print", city: "Bristol", country: "United Kingdom", owner: "leo", employees: "11-50", since: 2026, tags: ["Print"], contact: { name: "Owen Hart", role: "Director", email: "owen@brindle.example" }, about: "Short-run print with next-day courier delivery." },
  { id: "fjordline", name: "Fjordline Ferries", hue: "#2d7f9a", industry: "Transport", city: "Bergen", country: "Norway", owner: "sana", employees: "51-200", since: 2026, tags: ["Transport", "Pilot"], contact: { name: "Siri Dahl", role: "Head of Finance", email: "siri@fjordline.example" }, about: "Coastal ferries; a pilot on two routes." },
];
export const customer = (id: string) => CUSTOMERS.find((c) => c.id === id)!;

export type ContractStatus = "Active" | "Expiring" | "Awaiting signature" | "Draft" | "Ended";
export interface Contract {
  id: string;
  customer: string;
  arr: number;
  status: ContractStatus;
  /** First invoice month, "2025-03". */
  start: string;
  /** Renewal date, ISO. */
  renews: string;
  /** Last invoice month of an ended contract. */
  end?: string;
}

export const CONTRACTS: Contract[] = [
  { id: "CT-1004", customer: "ashgrove", arr: 214800, status: "Active", start: "2025-01", renews: "2027-04-01" },
  { id: "CT-1006", customer: "saltmarsh", arr: 182000, status: "Active", start: "2025-02", renews: "2027-02-01" },
  { id: "CT-1012", customer: "kestrel-freight", arr: 128400, status: "Expiring", start: "2025-01", renews: "2027-01-15" },
  { id: "CT-1015", customer: "tidewell", arr: 96000, status: "Expiring", start: "2025-01", renews: "2027-01-03" },
  { id: "CT-1018", customer: "ironleaf", arr: 88200, status: "Active", start: "2025-03", renews: "2027-03-01" },
  { id: "CT-1021", customer: "pinehollow", arr: 71500, status: "Active", start: "2025-05", renews: "2027-05-01" },
  { id: "CT-1023", customer: "meridale", arr: 64800, status: "Active", start: "2025-06", renews: "2027-06-01" },
  { id: "CT-1026", customer: "quayside", arr: 42000, status: "Active", start: "2025-08", renews: "2027-08-01" },
  { id: "CT-1027", customer: "sunpeak", arr: 36200, status: "Active", start: "2025-09", renews: "2027-09-01" },
  { id: "CT-1029", customer: "quarrystone", arr: 28500, status: "Active", start: "2025-10", renews: "2027-10-01" },
  { id: "CT-1031", customer: "copperpot", arr: 22900, status: "Active", start: "2025-11", renews: "2027-11-01" },
  { id: "CT-1034", customer: "kestrel-dental", arr: 19600, status: "Active", start: "2026-02", renews: "2027-02-01" },
  { id: "CT-1036", customer: "brindle", arr: 14800, status: "Active", start: "2026-04", renews: "2027-04-01" },
  { id: "CT-1038", customer: "fjordline", arr: 9800, status: "Active", start: "2026-07", renews: "2027-07-01" },
  { id: "CT-1040", customer: "saltmarsh", arr: 36000, status: "Awaiting signature", start: "2026-12", renews: "2027-12-01" },
  { id: "CT-1041", customer: "tidewell", arr: 104000, status: "Awaiting signature", start: "2027-01", renews: "2028-01-03" },
  { id: "CT-1042", customer: "ironleaf", arr: 12000, status: "Draft", start: "2026-12", renews: "2027-12-01" },
  { id: "CT-0998", customer: "kestrel-freight", arr: 84000, status: "Ended", start: "2024-01", renews: "2025-01-01", end: "2024-12" },
  { id: "CT-0999", customer: "ashgrove", arr: 160000, status: "Ended", start: "2024-01", renews: "2025-01-01", end: "2024-12" },
];

export type LeadStage = "New" | "Qualified" | "Proposal" | "Negotiation";
export type LeadSource = "Referral" | "Event" | "Website form" | "Other";
export interface Lead {
  id: string;
  name: string;
  title: string;
  company: string;
  stage: LeadStage;
  source: LeadSource;
  value: number;
  score: number;
  owner: string;
  lastTouch: string;
}

export const LEADS: Lead[] = [
  { id: "l1", name: "Hana Ito", title: "Finance Lead", company: "Kettle Robotics", stage: "Negotiation", source: "Event", value: 52500, score: 84, owner: "ivo", lastTouch: "2026-11-19" },
  { id: "l2", name: "Tomas Varga", title: "Buyer", company: "Glenmoor Schools", stage: "Negotiation", source: "Referral", value: 44000, score: 80, owner: "sana", lastTouch: "2026-11-21" },
  { id: "l3", name: "Marcus Bell", title: "CEO", company: "Redstart Marine", stage: "Qualified", source: "Referral", value: 38000, score: 71, owner: "sana", lastTouch: "2026-11-20" },
  { id: "l4", name: "Sofia Marin", title: "Managing Director", company: "Bluefin Seafood", stage: "Proposal", source: "Referral", value: 27400, score: 66, owner: "jonas", lastTouch: "2026-11-20" },
  { id: "l5", name: "Ama Owusu", title: "Head of Operations", company: "Lumen Optics", stage: "Qualified", source: "Website form", value: 12800, score: 58, owner: "leo", lastTouch: "2026-11-17" },
  { id: "l6", name: "Elif Sahin", title: "Owner", company: "Copperleaf Bakery", stage: "New", source: "Website form", value: 6400, score: 42, owner: "leo", lastTouch: "2026-11-18" },
  { id: "l7", name: "Kenji Mori", title: "IT Manager", company: "Arbor Health", stage: "New", source: "Other", value: 15000, score: 39, owner: "sana", lastTouch: "2026-11-18" },
  { id: "l8", name: "Rafael Lima", title: "Producer", company: "Ember Studios", stage: "New", source: "Event", value: 8200, score: 33, owner: "ivo", lastTouch: "2026-11-14" },
];

/** Leads through the pipeline since January: how many reached each step. */
export const PIPELINE_FUNNEL = [
  { label: "New", n: 64 },
  { label: "Qualified", n: 41 },
  { label: "Proposal", n: 23 },
  { label: "Negotiation", n: 14 },
  { label: "Won", n: 9 },
];

/* ── Invoices, worked out from the contracts ── */

export type InvoiceStatus = "Draft" | "Upcoming" | "Sent" | "Overdue" | "Paid";
export type Method = "Bank transfer" | "Card" | "Direct debit";
export interface Invoice {
  id: string;
  customer: string;
  contract: string;
  amount: number;
  issued: string;
  due: string;
  status: InvoiceStatus;
  paid?: string;
  method: Method;
}

const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const at = (d: string) => Date.parse(`${d}T00:00:00Z`);
export const daysBetween = (from: string, to: string) => Math.round((at(to) - at(from)) / DAY);
const addDays = (d: string, n: number) => iso(at(d) + n * DAY);
const monthKey = (y: number, m: number) => `${y}-${String(m).padStart(2, "0")}`;
const months = (from: string, to: string) => {
  const out: string[] = [];
  let [y, m] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  while (y < ty || (y === ty && m <= tm)) {
    out.push(monthKey(y, m));
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
};

/** The unpaid past-due invoices: customer and month. Everything else issued before November is paid. */
const LATE: Record<string, true> = { "pinehollow:2026-08": true, "pinehollow:2026-09": true, "pinehollow:2026-10": true, "kestrel-freight:2026-09": true, "kestrel-freight:2026-10": true, "sunpeak:2026-09": true, "sunpeak:2026-10": true };
/** November invoices already paid early. */
const PAID_EARLY: Record<string, true> = { ashgrove: true, saltmarsh: true, ironleaf: true, quarrystone: true, brindle: true };
/** Customers whose December invoice is still a draft (a contract change waits on it). */
const DRAFT_DEC: Record<string, true> = { saltmarsh: true, ironleaf: true };
const METHODS: Method[] = ["Bank transfer", "Card", "Direct debit"];

function buildInvoices(): Invoice[] {
  const out: Invoice[] = [];
  let no = 120;
  // A small, fixed wobble so months differ; the same every render.
  const wobble = (i: number) => 1 + (((i * 37) % 11) - 5) / 100;
  for (const c of CONTRACTS) {
    if (c.status === "Awaiting signature" || c.status === "Draft") continue;
    const last = c.end ?? "2026-12";
    const ms = months(c.start, last);
    ms.forEach((m, i) => {
      no += 1;
      const issued = `${m}-01`;
      const due = addDays(issued, 30);
      const amount = Math.round((c.arr / 12) * wobble(i + c.arr / 100));
      const key = `${c.customer}:${m}`;
      const method = METHODS[(no * 7) % 3];
      const base = { id: "", customer: c.customer, contract: c.id, amount, issued, due, method };
      if (m === "2026-12") out.push({ ...base, status: DRAFT_DEC[c.customer] ? "Draft" : "Upcoming" });
      else if (m === "2026-11") out.push(PAID_EARLY[c.customer] ? { ...base, status: "Paid", paid: addDays(issued, 8 + (no % 9)) } : { ...base, status: "Sent" });
      else if (LATE[key]) out.push({ ...base, status: "Overdue" });
      else out.push({ ...base, status: "Paid", paid: addDays(issued, 33 + ((no * 13) % 9)) });
    });
  }
  out.sort((a, b) => a.issued.localeCompare(b.issued) || a.customer.localeCompare(b.customer));
  return out.map((inv, i) => ({ ...inv, id: `INV-${String(700 + i).padStart(5, "0")}` }));
}

export const INVOICES: Invoice[] = buildInvoices();

/* ── Numbers the screens share ── */

export const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);
export const usd = (n: number, cents = false) => `$${n.toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })}`;
export const usdK = (n: number) => (n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : n >= 1000 ? `$${Math.round(n / 1000)}k` : usd(n));
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fmtDate = (d: string, year = true) => {
  const [y, m, day] = d.split("-").map(Number);
  return `${MONTHS[m - 1]} ${day}${year ? `, ${y}` : ""}`;
};
export const monthName = (m: string) => MONTHS[Number(m.split("-")[1]) - 1];

export const liveContracts = () => CONTRACTS.filter((c) => c.status === "Active" || c.status === "Expiring");
export const arr = () => sum(liveContracts().map((c) => c.arr));
export const contractOf = (customerId: string) => liveContracts().find((c) => c.customer === customerId);
export const daysLate = (inv: Invoice) => (inv.status === "Overdue" ? daysBetween(inv.due, TODAY) : 0);
export const overdue = () => INVOICES.filter((i) => i.status === "Overdue");
export const outstanding = () => INVOICES.filter((i) => i.status === "Overdue" || i.status === "Sent");
export const openInvoicesOf = (customerId: string) => outstanding().filter((i) => i.customer === customerId);
export const renewalsWithin = (days: number) => liveContracts().filter((c) => daysBetween(TODAY, c.renews) <= days && daysBetween(TODAY, c.renews) >= 0);

/** At risk: a late invoice and no reply in 21 days. */
const QUIET: Record<string, true> = { pinehollow: true, sunpeak: true };
export const stageOf = (customerId: string): Stage => (QUIET[customerId] ? "At risk" : contractOf(customerId)?.status === "Expiring" ? "Renewal" : "Customer");

/** Invoiced and collected per whole month, the last `n` months before the current one. */
export function monthlyMoney(n: number) {
  const all = months("2025-01", "2026-10").slice(-n);
  return all.map((m) => ({
    month: m,
    label: monthName(m),
    invoiced: sum(INVOICES.filter((i) => i.issued.startsWith(m) && i.status !== "Draft" && i.status !== "Upcoming").map((i) => i.amount)),
    collected: sum(INVOICES.filter((i) => i.paid?.startsWith(m)).map((i) => i.amount)),
  }));
}

export const collectedIn = (m: string) => sum(INVOICES.filter((i) => i.paid?.startsWith(m)).map((i) => i.amount));
export const nextThirtyDays = () => INVOICES.filter((i) => i.status === "Upcoming" || i.status === "Draft");

export const LEAD_SOURCES: LeadSource[] = ["Referral", "Event", "Website form", "Other"];
export const pipelineBySource = () => LEAD_SOURCES.map((s) => ({ source: s, value: sum(LEADS.filter((l) => l.source === s).map((l) => l.value)) }));

/* ── Workspaces: one engagement with a customer each ── */

export type AppState = { kind: "running"; text: string } | { kind: "sync"; step: number; of: number; text: string; left: string } | { kind: "warning"; text: string };
export interface WorkspaceApp {
  id: string;
  name: string;
  icon: "payments" | "sheets" | "mailroom" | "calendar";
  line: string;
  owner: string;
  state: AppState;
  cost: number;
}
export interface Attention {
  id: string;
  icon: "warning" | "failed" | "invite";
  title: string;
  line: string;
  /** Who to message about it. */
  owner: string;
  action: { id: string; label: string; primary?: boolean };
}
export interface Workspace {
  id: string;
  customer: string;
  title: string;
  status: { label: string; tone: "success" | "warning" };
  description: string;
  apps: WorkspaceApp[];
  attention: Attention[];
  budget: { total: number; platform: number; apps: number; projected: number; by: string; daysLeft: number };
  sponsor: string;
  region: string;
  team: { person: string; does: string }[];
}

export const WORKSPACES: Workspace[] = [
  {
    id: "freight-billing",
    customer: "kestrel-freight",
    title: "Freight billing rollout",
    status: { label: "On track", tone: "success" },
    description: "Moving Kestrel's route billing off spreadsheets onto Payments and Sheets before the January renewal.",
    apps: [
      { id: "payments", name: "Payments", icon: "payments", line: "Card and bank payments on route invoices", owner: "sana", state: { kind: "running", text: "Running · synced 6:00 AM" }, cost: 612.6 },
      { id: "sheets", name: "Sheets", icon: "sheets", line: "Import of four years of route billing", owner: "ivo", state: { kind: "sync", step: 2, of: 4, text: "Step 2 of 4 · importing", left: "8 min left" }, cost: 483.4 },
      { id: "mailroom", name: "Mailroom", icon: "mailroom", line: "Shared inbox for the Gothenburg finance team", owner: "leo", state: { kind: "warning", text: "Mail token expires in 3 days" }, cost: 196 },
    ],
    attention: [
      { id: "token", icon: "warning", title: "Mailroom token expires in 3 days", line: "Replies stop arriving", owner: "leo", action: { id: "reconnect", label: "Reconnect", primary: true } },
      { id: "import", icon: "failed", title: "Import step “route_rates” failed", line: "Today at 2:14 AM · row 18,204", owner: "ivo", action: { id: "view-run", label: "View run" } },
      { id: "invite", icon: "invite", title: "Invite not accepted", line: "theo@kestrelfreight.example · 2 days ago", owner: "sana", action: { id: "resend", label: "Resend" } },
    ],
    budget: { total: 8400, platform: 4120.4, apps: 1292, projected: 7780, by: "Nov 30", daysLeft: 9 },
    sponsor: "Theo Lindqvist",
    region: "European Union",
    team: [
      { person: "sana", does: "Account lead · Payments" },
      { person: "ivo", does: "Data import · Sheets" },
      { person: "leo", does: "Mailroom" },
    ],
  },
  {
    id: "guest-messaging",
    customer: "saltmarsh",
    title: "Guest messaging pilot",
    status: { label: "Over budget", tone: "warning" },
    description: "One inbox for guest requests across four Saltmarsh hotels, with drafted replies a person sends.",
    apps: [
      { id: "mailroom", name: "Mailroom", icon: "mailroom", line: "Guest requests from four front desks", owner: "leo", state: { kind: "running", text: "Running · 412 threads this week" }, cost: 1480 },
      { id: "calendar", name: "Calendar", icon: "calendar", line: "Room turnovers and late check-outs", owner: "aiko", state: { kind: "running", text: "Running · synced 7:30 AM" }, cost: 356.2 },
    ],
    attention: [
      { id: "spend", icon: "warning", title: "Drafted replies ran 38% over pace", line: "Weekend arrivals at the Kyoto hotels", owner: "leo", action: { id: "raise-cap", label: "Raise cap", primary: true } },
      { id: "invite", icon: "invite", title: "Invite not accepted", line: "frontdesk@saltmarsh.example · 5 days ago", owner: "aiko", action: { id: "resend", label: "Resend" } },
    ],
    budget: { total: 4000, platform: 2310, apps: 1836.2, projected: 5120, by: "Nov 30", daysLeft: 9 },
    sponsor: "Mei Arata",
    region: "Japan",
    team: [
      { person: "leo", does: "Account lead · Mailroom" },
      { person: "aiko", does: "Guest flows · Calendar" },
    ],
  },
];

/* ── Timeline of a customer, for the record ── */

export interface CustomerEvent {
  id: string;
  kind: "email" | "call" | "meeting" | "note" | "payment" | "stage";
  at: string;
  title: string;
  body?: string;
  author?: string;
  detail?: string;
}

export function eventsOf(customerId: string): CustomerEvent[] {
  const c = customer(customerId);
  const owner = person(c.owner).name;
  const paid = INVOICES.filter((i) => i.customer === customerId && i.paid && i.paid <= TODAY)
    .slice(-2)
    .map((i) => ({ id: `pay-${i.id}`, kind: "payment" as const, at: `${i.paid}T09:00:00Z`, title: `${i.id} paid`, detail: usd(i.amount), author: c.contact.name }));
  return [
    { id: "e1", kind: "email", at: "2026-11-18T10:24:00Z", title: "Seat count for 2027", body: `${c.contact.name} asked how many seats the renewal covers before signing.`, author: c.contact.name, detail: "Received" },
    { id: "e2", kind: "call", at: "2026-11-12T14:00:00Z", title: "Quarterly check-in", body: "Usage is up since the summer, mostly route planning. Billing import is next.", author: owner, detail: "32 min" },
    { id: "e3", kind: "note", at: "2026-11-05T08:40:00Z", title: "Prefers invoices in one monthly PDF", author: owner },
    ...paid,
    { id: "e4", kind: "meeting", at: "2026-10-21T13:00:00Z", title: "Workspace kickoff", body: "Payments first, then Sheets, then the shared inbox.", author: owner, detail: "4 attendees" },
  ];
}
