import type { AnnunciatorLamp } from "../../annunciator/annunciator";
import type { ChartDatum } from "../../chart/chart";
import type { SettingsNavItem } from "../../blocks/settings/settings-layout";

/** The words and numbers of the Back Office screens, for a made-up cold store. Replace them with yours. */

export const SITES = [
  { id: "kelda", name: "Kelda Cold Store", description: "6 rooms, 3 docks" },
  { id: "kelda-north", name: "Kelda North", description: "2 rooms, 1 dock" },
];
export const USER = { name: "Marit Osei", email: "marit@kelda.example" };

/* ── Overview ── */

export const FIGURES = [
  { label: "Pallets in store", value: "1,842", note: "of 2,400" },
  { label: "Warmest room", value: "−17.4 °C", note: "Room 4, limit −18 °C", alarm: true },
  { label: "Lorries in today", value: "14", note: "9 unloaded" },
  { label: "Lorries out today", value: "11", note: "6 loaded" },
];

export const LAMPS: AnnunciatorLamp[] = [
  { id: "chiller-2", label: "Chiller 2", tone: "warning", active: true },
  { id: "room-4", label: "Room 4 warm", active: true },
  { id: "dock-3", label: "Dock 3 door", active: true },
  { id: "power", label: "Mains power", tone: "warning", active: false },
  { id: "chiller-1", label: "Chiller 1", tone: "warning", active: false },
  { id: "room-1", label: "Room 1 warm", active: false },
  { id: "dock-1", label: "Dock 1 door", active: false },
  { id: "lift", label: "Goods lift", active: false },
];

/** What a warning is written in: the amber of the lamps, dark enough to read. */
export const ALARM = "text-amber-800 dark:text-amber-400";
/** Above this a room is too warm, in °C. */
export const LIMIT = -18;

export const TODO = [
  { title: "Move 38 pallets out of Room 4", detail: "Room 2 has space for all of them", due: "Now" },
  { title: "Let the engineer in", detail: "Chiller 2, gate B", due: "14:20" },
  { title: "Release C-4068 to the haulier", detail: "The temperature log is complete", due: "14:30" },
  { title: "Call Fennimore about 6 late pallets", detail: "Booked out for this morning", due: "15:00" },
];

export const DOCKS = [
  { time: "13:50", dock: "Dock 3", haulier: "Aldertrans", load: "Peas, 5 kg", pallets: 22, state: "Unloading" },
  { time: "14:30", dock: "Dock 1", haulier: "Northgate Haulage", load: "Haddock fillets", pallets: 18, state: "On the road" },
  { time: "15:10", dock: "Dock 2", haulier: "Aldertrans", load: "Bread rolls", pallets: 26, state: "On the road" },
  { time: "16:00", dock: "Dock 1", haulier: "Rydal & Sons", load: "Ice cream, tubs", pallets: 12, state: "Late, 25 min", alarm: true },
];

/* ── Consignments ── */

/** Pallets in and out, one row a day; 1 October is a Thursday, and nothing moves on Sundays. */
export const MOVES: ChartDatum[] = [
  [96, 71], [104, 88], [58, 44], [0, 0], [112, 79], [91, 103], [108, 97], [99, 84], [121, 90], [62, 51], [0, 0], [94, 118], [87, 92], [117, 86],
].map(([into, out], i) => ({ day: `${i + 1} Oct`, into, out }));

export interface Consignment {
  id: string;
  goods: string;
  customer: string;
  room: string;
  pallets: number;
  /** Warmest reading since it came in, in °C. */
  warmest: number;
  leaves: string;
  state: "In store" | "Leaving" | "On hold";
}

export const CONSIGNMENTS: Consignment[] = [
  { id: "C-4068", goods: "Haddock fillets", customer: "Fennimore", room: "Room 1", pallets: 18, warmest: -20.1, leaves: "14 Oct", state: "Leaving" },
  { id: "C-4071", goods: "Peas, 5 kg", customer: "Larkfield Foods", room: "Room 4", pallets: 22, warmest: -17.4, leaves: "21 Oct", state: "On hold" },
  { id: "C-4072", goods: "Ice cream, tubs", customer: "Sorrel & Finch", room: "Room 4", pallets: 16, warmest: -17.6, leaves: "16 Oct", state: "On hold" },
  { id: "C-4073", goods: "Bread rolls", customer: "Millbrook Bakery", room: "Room 2", pallets: 26, warmest: -19.2, leaves: "14 Oct", state: "Leaving" },
  { id: "C-4075", goods: "Blackcurrants", customer: "Larkfield Foods", room: "Room 2", pallets: 9, warmest: -19.8, leaves: "2 Nov", state: "In store" },
  { id: "C-4076", goods: "Puff pastry", customer: "Millbrook Bakery", room: "Room 3", pallets: 31, warmest: -20.4, leaves: "18 Oct", state: "In store" },
  { id: "C-4079", goods: "Prawns, peeled", customer: "Fennimore", room: "Room 1", pallets: 14, warmest: -21.0, leaves: "23 Oct", state: "In store" },
  { id: "C-4080", goods: "Sweetcorn", customer: "Larkfield Foods", room: "Room 3", pallets: 27, warmest: -20.7, leaves: "30 Oct", state: "In store" },
  { id: "C-4082", goods: "Sorbet, lemon", customer: "Sorrel & Finch", room: "Room 1", pallets: 8, warmest: -20.9, leaves: "19 Oct", state: "In store" },
  { id: "C-4083", goods: "Fish stock", customer: "Fennimore", room: "Room 3", pallets: 11, warmest: -20.2, leaves: "4 Nov", state: "In store" },
];

/* ── Settings ── */

export const SETTINGS: SettingsNavItem[] = [
  { id: "alarms", label: "Alarms" },
  { id: "rooms", label: "Rooms" },
  { id: "docks", label: "Docks" },
  { id: "people", label: "People", badge: 12 },
];

export const LIMITS = [
  { id: "limit-warm", label: "Warmest a room may get", hint: "The lamp comes on above this", value: "-18", unit: "°C" },
  { id: "limit-door", label: "Longest a dock door may stay open", hint: "Counted from the moment it lifts", value: "4", unit: "min" },
  { id: "limit-call", label: "Call the night watch after", hint: "If nobody has pressed the lamp", value: "10", unit: "min" },
];

export const LEVERS = [
  { id: "intake", label: "Take deliveries", description: "Off turns every lorry away at the gate and tells the hauliers", on: true },
  { id: "defrost", label: "Defrost at night", description: "One room at a time, between 1:00 and 4:00", on: true },
  { id: "watch", label: "Night watch", description: "Phones whoever is on call when a lamp stays unanswered", on: false },
];
