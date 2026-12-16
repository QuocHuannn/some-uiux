/* Sample data for the Team Directory template: a fictional wind-energy co-op with three hubs on three continents.
   Replace it with your HR or identity API. No React here. */

export interface Hub {
  id: string;
  name: string;
  timeZone: string;
  /** Local shift hours, 24 h clock. */
  hours: [number, number];
}

export interface Leave {
  id: string;
  person: string;
  kind: "Annual leave" | "Parental leave" | "Training" | "Sick day";
  /** Inclusive ISO dates. */
  from: string;
  to: string;
  note?: string;
  state: "requested" | "approved" | "declined";
}

export interface Person {
  id: string;
  name: string;
  title: string;
  crew: string;
  hub: string;
  /** Person id of their lead; null at the top. */
  lead: string | null;
  email: string;
  phone: string;
  /** ISO date they started, or will start. */
  since: string;
  skills: string[];
  pronouns?: string;
}

export const HUBS: Hub[] = [
  { id: "bis", name: "Bismarck", timeZone: "America/Chicago", hours: [7, 16] },
  { id: "abz", name: "Aberdeen", timeZone: "Europe/London", hours: [8, 17] },
  { id: "hba", name: "Hobart", timeZone: "Australia/Hobart", hours: [7, 15] },
];

export const CREWS = ["Field crews", "Grid and data", "Member services"];

/** The demo's clock: Wednesday 21 April 2027, 15:10 UTC. */
export const NOW = new Date(Date.UTC(2027, 3, 21, 15, 10));
export const ME = "rosa";

export const PEOPLE: Person[] = [
  { id: "rosa", name: "Rosa Lindqvist", title: "Operations director", crew: "Grid and data", hub: "abz", lead: null, email: "rosa@tallgrass.example", phone: "+44 1224 555 018", since: "2019-03-04", skills: ["Grid codes", "Budgets", "Safety audits"], pronouns: "she/her" },
  { id: "dmitri", name: "Dmitri Okonkwo", title: "Field crew lead", crew: "Field crews", hub: "bis", lead: "rosa", email: "dmitri@tallgrass.example", phone: "+1 701 555 0142", since: "2020-06-15", skills: ["Blade repair", "Rope access", "Crane plans"] },
  { id: "hana", name: "Hana Takeda", title: "Turbine technician", crew: "Field crews", hub: "bis", lead: "dmitri", email: "hana@tallgrass.example", phone: "+1 701 555 0187", since: "2022-09-01", skills: ["Gearboxes", "Vibration checks"], pronouns: "she/her" },
  { id: "wes", name: "Wes Arbuckle", title: "Turbine technician", crew: "Field crews", hub: "bis", lead: "dmitri", email: "wes@tallgrass.example", phone: "+1 701 555 0119", since: "2023-02-20", skills: ["Electrical", "Climb rescue"] },
  { id: "iona", name: "Iona MacRae", title: "Offshore technician", crew: "Field crews", hub: "abz", lead: "dmitri", email: "iona@tallgrass.example", phone: "+44 1224 555 044", since: "2021-11-08", skills: ["Offshore transfer", "Bolt torque"] },
  { id: "callum", name: "Callum Reid", title: "Data engineer", crew: "Grid and data", hub: "abz", lead: "rosa", email: "callum@tallgrass.example", phone: "+44 1224 555 071", since: "2024-01-08", skills: ["SCADA feeds", "Python", "Forecasts"], pronouns: "he/him" },
  { id: "priya", name: "Priya Venkatesan", title: "Grid analyst", crew: "Grid and data", hub: "hba", lead: "callum", email: "priya@tallgrass.example", phone: "+61 3 5550 1203", since: "2025-05-12", skills: ["Curtailment", "Market bids"] },
  { id: "tomas", name: "Tomás Ferreira", title: "Member services lead", crew: "Member services", hub: "hba", lead: "rosa", email: "tomas@tallgrass.example", phone: "+61 3 5550 1288", since: "2021-04-19", skills: ["Billing", "Town meetings"] },
  { id: "ama", name: "Ama Boateng", title: "Member advisor", crew: "Member services", hub: "abz", lead: "tomas", email: "ama@tallgrass.example", phone: "+44 1224 555 090", since: "2023-08-28", skills: ["Dividends", "Onboarding"], pronouns: "she/her" },
  { id: "jules", name: "Jules Moreau", title: "Member advisor", crew: "Member services", hub: "bis", lead: "tomas", email: "jules@tallgrass.example", phone: "+1 701 555 0163", since: "2027-05-03", skills: ["Spanish", "Phone support"] },
  { id: "noor", name: "Noor Haddad", title: "Safety officer", crew: "Field crews", hub: "hba", lead: "rosa", email: "noor@tallgrass.example", phone: "+61 3 5550 1250", since: "2020-10-05", skills: ["Permits to work", "First aid training"] },
];

export const LEAVE: Leave[] = [
  { id: "l1", person: "hana", kind: "Annual leave", from: "2027-04-19", to: "2027-04-23", state: "approved" },
  { id: "l2", person: "wes", kind: "Training", from: "2027-05-04", to: "2027-05-06", note: "Advanced rescue course in Fargo. Covers the climb recertification due in June.", state: "requested" },
  { id: "l3", person: "priya", kind: "Annual leave", from: "2027-05-10", to: "2027-05-14", note: "Family wedding in Chennai.", state: "requested" },
  { id: "l4", person: "iona", kind: "Sick day", from: "2027-04-22", to: "2027-04-22", state: "requested" },
  { id: "l5", person: "callum", kind: "Parental leave", from: "2027-05-17", to: "2027-07-09", state: "approved" },
  { id: "l6", person: "ama", kind: "Annual leave", from: "2027-04-28", to: "2027-04-30", state: "approved" },
];

const DAY = 86_400_000;
export const isoDay = (iso: string) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
export const daysIn = (l: Leave) => Math.round((isoDay(l.to) - isoDay(l.from)) / DAY) + 1;
