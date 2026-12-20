/**
 * The made-up content of the Timetable landing page: the departures on the hero board, one install line and snippet
 * per platform, the 2026 releases on the line, and the fare chart. Ashway and its api.ashway.example host are
 * invented; replace them with yours.
 */
import type { ActorState } from "@/lib/some-uiux/types";

/* ── Departures board ── */

export type BoardStatus = "departed" | "on-time" | "boarding" | "held" | "released" | "delayed" | "stopped";

/** Board wording (split-flap letters only) and the kit state that colours it. */
export const BOARD_STATUS: Record<BoardStatus, { flap: string; label: string; state: ActorState }> = {
  departed: { flap: "DEPARTED", label: "Departed", state: "finished" },
  "on-time": { flap: "ON TIME", label: "On time", state: "busy" },
  boarding: { flap: "BOARDING", label: "Boarding", state: "busy" },
  held: { flap: "HELD", label: "Held at the signal", state: "blocked" },
  released: { flap: "RELEASED", label: "Released, running", state: "busy" },
  delayed: { flap: "DELAYED", label: "Delayed, retrying", state: "failed" },
  stopped: { flap: "STOPPED", label: "Stopped", state: "failed" },
};

export interface Departure {
  id: string;
  /** Scheduled time, "HH:MM". */
  time: string;
  /** The run's name on the board (letters, digits and spaces; at most RUN_TILES long). */
  run: string;
  /** Where the run is going, in words. */
  to: string;
  stops: number;
  status: BoardStatus;
}

export const RUN_TILES = 8;
/** Tiles in the status column: the longest status. */
export const STATUS_TILES = 8;

export const DEPARTURES: Departure[] = [
  { id: "qa", time: "08:40", run: "NIGHTLY", to: "Regression suite, 214 checks", stops: 6, status: "departed" },
  { id: "payouts", time: "09:05", run: "PAYOUTS", to: "Partner payouts, Friday batch", stops: 5, status: "held" },
  { id: "prices", time: "09:15", run: "PRICES", to: "Shelf price check, 3 regions", stops: 7, status: "delayed" },
  { id: "triage", time: "09:22", run: "TRIAGE", to: "Support inbox, 38 tickets", stops: 4, status: "boarding" },
  { id: "renewals", time: "09:30", run: "RENEWALS", to: "Contract renewal drafts", stops: 5, status: "on-time" },
];

/** The board clock starts here (minutes after midnight) and stops at BOARD_END. */
export const BOARD_START = 9 * 60 + 20;
export const BOARD_END = 9 * 60 + 28;
/** Scripted board changes at a board minute, while the visitor has not touched the board. */
export const BOARD_SCRIPT: { at: number; id: string; status: BoardStatus }[] = [
  { at: 9 * 60 + 22, id: "triage", status: "departed" },
  { at: 9 * 60 + 24, id: "prices", status: "on-time" },
  { at: 9 * 60 + 27, id: "renewals", status: "boarding" },
];
/** Real milliseconds per board minute. */
export const BOARD_MINUTE_MS = 2600;

/** What the held run asks for. */
export const HELD_REQUEST = {
  id: "payouts",
  stop: "Send",
  ask: "Send 14 partner payouts, €21,380 in all, from the Friday batch.",
  why: "Stop 4 of 5 moves money, so the run waits here for a person.",
};

export const clockText = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/* ── Signals ── */

export type SignalId = "hold" | "resume" | "relief";

export const SIGNALS: { id: SignalId; label: string; title: string; body: string; steps: string[] }[] = [
  {
    id: "hold",
    label: "Hold",
    title: "Risky stops wait at a red signal.",
    body: "Mark a stop that sends, pays or deletes, and the run pulls up before it until a person releases it, or your timeout cancels it. Waiting costs nothing.",
    steps: ["Plan, fetch, draft and check run straight through", "The signal before Send shows red", "A person releases the run", "Send completes"],
  },
  {
    id: "resume",
    label: "Resume",
    title: "A failed stop restarts itself, not the whole run.",
    body: "Every stop is checkpointed. When Check fails on a timeout, the run picks up at Check with the drafts it already paid for, so nothing runs twice.",
    steps: ["The run reaches Check", "Check times out", "The run restarts at Check, not at Plan", "Send completes"],
  },
  {
    id: "relief",
    label: "Relief line",
    title: "When a tool is down, the run takes the line you named.",
    body: "Give any stop a relief: a second model, a mirror, a cached source. The run diverts around the outage and rejoins the line, and the receipt says which way it went.",
    steps: ["Draft's model stops answering", "The run switches to the relief line", "A backup model drafts on the relief line", "It rejoins at Check, and Send completes"],
  },
];

/* ── The line: the 2026 releases ── */

export interface Release {
  version: string;
  month: string;
  title: string;
  body: string;
  /** Additions to the API, in its own words. */
  adds: string[];
  /** A new platform joined the line here. */
  interchange?: string;
}

export const RELEASES: Release[] = [
  { version: "4.0", month: "Jan", title: "Runs in stops", body: "A run is a row of named stops, and each one is checkpointed as it finishes.", adds: ["stops[] on every run"] },
  { version: "4.1", month: "Feb", title: "Hold signals", body: "Any stop can wait for a person, with a timeout that cancels or continues.", adds: ["hold on a stop", "POST /runs/{id}/release"] },
  { version: "4.2", month: "Mar", title: "Python at parity", body: "The Python SDK covers every call the TypeScript one does, async included.", adds: ["ashway for Python 3.9+"], interchange: "Python" },
  { version: "4.3", month: "Apr", title: "Resume where it failed", body: "A failed run restarts at the stop that failed, with earlier results kept.", adds: ["resume_from"] },
  { version: "4.4", month: "Jun", title: "Relief lines", body: "Name a fallback model, tool or source for a stop; outages divert instead of failing.", adds: ["relief on a stop"] },
  { version: "4.5", month: "Jul", title: "Run receipts", body: "A signed record of every stop, its inputs hashed, for audits and disputes.", adds: ["GET /runs/{id}/receipt"] },
  { version: "4.6", month: "Aug", title: "Fare limits", body: "Set what a run may spend. Close to the limit, it holds instead of overspending.", adds: ["fare_limit", "held_reason"] },
  { version: "4.7", month: "Sep", title: "The command line", body: "Follow a run from a terminal, release holds and replay stops by name.", adds: ["ashway tail", "ashway release"], interchange: "CLI" },
  { version: "4.8", month: "Oct", title: "Events per stop", body: "Webhooks fire as a run arrives at and leaves each stop, signed and retried.", adds: ["stop.arrived", "stop.left"] },
  { version: "4.9", month: "Nov", title: "Quiet hours", body: "Holds raised overnight wait for the morning rota instead of paging someone.", adds: ["quiet_hours"] },
  { version: "4.10", month: "Dec", title: "Replays", body: "Run any past run again against a new prompt, stop by stop, and compare.", adds: ["POST /runs/{id}/replay"] },
];

export const NEXT_RELEASE = { version: "4.11", month: "Feb", title: "Shared timetables", body: "Schedules several teams can read and hold from one place." };

/** Running count of additions up to and including release `i`. */
export const addsThrough = (i: number) => RELEASES.slice(0, i + 1).reduce((n, r) => n + r.adds.length, 0);

/* ── Platforms ── */

export type PlatformId = "ts" | "py" | "http" | "cli";

export const PLATFORMS: { id: PlatformId; number: number; label: string; language: string; filename: string; install: string; code: string }[] = [
  {
    id: "ts",
    number: 1,
    label: "TypeScript",
    language: "ts",
    filename: "payouts.ts",
    install: "npm install @ashway/runs",
    code: `import { Ashway } from "@ashway/runs";

const ashway = new Ashway({ key: process.env.ASHWAY_KEY });

const run = await ashway.runs.create({
  name: "payouts",
  stops: [
    { name: "fetch", tool: "ledger.export" },
    { name: "check", relief: "ledger.mirror" },
    { name: "send", hold: { timeout: "4h", then: "cancel" } },
  ],
  fareLimit: 2.5,
});

for await (const event of run.events()) {
  if (event.type === "stop.held") notify(event.stop, run.id);
}`,
  },
  {
    id: "py",
    number: 2,
    label: "Python",
    language: "python",
    filename: "payouts.py",
    install: "pip install ashway",
    code: `from ashway import Ashway

ashway = Ashway()  # reads ASHWAY_KEY

run = ashway.runs.create(
    name="payouts",
    stops=[
        {"name": "fetch", "tool": "ledger.export"},
        {"name": "check", "relief": "ledger.mirror"},
        {"name": "send", "hold": {"timeout": "4h", "then": "cancel"}},
    ],
    fare_limit=2.5,
)

for event in run.events():
    if event.type == "stop.held":
        notify(event.stop, run.id)`,
  },
  {
    id: "http",
    number: 3,
    label: "HTTP",
    language: "bash",
    filename: "create-run.sh",
    install: "curl https://api.ashway.example/v4/health",
    code: `curl https://api.ashway.example/v4/runs \\
  -H "Authorization: Bearer $ASHWAY_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "payouts",
    "stops": [
      { "name": "fetch", "tool": "ledger.export" },
      { "name": "check", "relief": "ledger.mirror" },
      { "name": "send", "hold": { "timeout": "4h", "then": "cancel" } }
    ],
    "fare_limit": 2.5
  }'`,
  },
  {
    id: "cli",
    number: 4,
    label: "CLI",
    language: "bash",
    filename: "terminal",
    install: "curl -fsSL https://ashway.example/install.sh | sh",
    code: `# Start the run from a file of stops
ashway runs create payouts --stops ./payouts.stops.json --fare-limit 2.50

# Follow it stop by stop
ashway tail payouts

# Release the hold at Send once you have read it
ashway release payouts --stop send`,
  },
];

/* ── Fares ── */

export type FareId = "perStop" | "season";

/** The two fares: a monthly base, the stops it includes, and the price of every 1,000 stops after that. */
export const FARES: Record<FareId, { name: string; monthly: number; included: number; perThousand: number }> & { days: number } = {
  perStop: { name: "Per stop", monthly: 0, included: 20_000, perThousand: 0.6 },
  season: { name: "Season", monthly: 240, included: 600_000, perThousand: 0.35 },
  days: 30,
};

export const FARE_IDS: FareId[] = ["perStop", "season"];

export interface FareQuote {
  stops: number;
  perStop: number;
  season: number;
  cheaper: FareId;
}

const fareFor = (id: FareId, stops: number) => {
  const f = FARES[id];
  return Math.round((f.monthly + (Math.max(0, stops - f.included) / 1000) * f.perThousand) * 100) / 100;
};

/** Stops in a month, what each fare costs for them in US dollars, and the cheaper one (Per stop on a tie). */
export function fareQuote(runsPerDay: number, stopsPerRun: number): FareQuote {
  const stops = runsPerDay * stopsPerRun * FARES.days;
  const perStop = fareFor("perStop", stops);
  const season = fareFor("season", stops);
  return { stops, perStop, season, cheaper: perStop <= season ? "perStop" : "season" };
}

/** A test key derived from the email, so the same address always shows the same key (no randomness in render). */
export function testKeyFor(email: string): string {
  let h = 2166136261;
  for (const c of email.trim().toLowerCase()) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  let g = h ^ 0x9e3779b9;
  g = Math.imul(g ^ (g >>> 15), 2246822507) >>> 0;
  return `ash_test_${h.toString(36).padStart(7, "0")}${g.toString(36).padStart(7, "0")}`;
}
