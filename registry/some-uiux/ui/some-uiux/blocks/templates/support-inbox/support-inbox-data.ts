/** @registry part-of="template-support-inbox" */
/**
 * Sample data for the Support Inbox template: the care team of an e-bike subscription service. Every name, figure and
 * message is invented. Replace it with your helpdesk records.
 */

export type InboxChannel = "email" | "chat" | "sms";
export type InboxStatus = "open" | "snoozed" | "done";
export type InboxPriority = "low" | "normal" | "high" | "urgent";
export type InboxTagTone = "neutral" | "accent" | "info" | "success" | "warning" | "danger";

export interface InboxTeammate {
  id: string;
  name: string;
  /** Shown under the name in the sidebar footer for the current person. */
  role?: string;
  /** Open conversations they can carry before their load bar fills. */
  capacity: number;
  /** "Off today", "Workshop shift": replaces the load bar and keeps them out of auto assignment. */
  away?: string;
}

export interface InboxTag {
  id: string;
  label: string;
  tone: InboxTagTone;
}

export interface InboxAttachment {
  id: string;
  name: string;
  /** "84 KB". */
  size: string;
  /** Images open in a preview. `src` is optional: without it the sample draws a stand-in picture. */
  kind: "image" | "file";
  src?: string;
  /** Alt text for an image. */
  alt?: string;
}

export type InboxItem =
  | { id: string; kind: "message"; from: "customer" | string; text: string; at: string; attachments?: InboxAttachment[] }
  | { id: string; kind: "note"; by: string; text: string; at: string }
  | { id: string; kind: "event"; text: string; at: string };

export interface InboxRepair {
  id: string;
  title: string;
  stages: string[];
  /** Index into stages. */
  stage: number;
}

export interface InboxCustomer {
  id: string;
  name: string;
  email: string;
  phone?: string;
  city: string;
  /** Their local time, already formatted ("7:40 AM"). */
  localTime: string;
  since: string;
  plan: string;
  bike: string;
  monthly: number;
  nextCharge: string;
  deposit: number;
  repair?: InboxRepair;
  earlier: { id: string; subject: string; when: string }[];
}

export interface InboxConversation {
  id: string;
  ref: string;
  customer: string;
  subject: string;
  channel: InboxChannel;
  status: InboxStatus;
  priority: InboxPriority;
  tags: string[];
  /** Teammate id, or null when nobody holds it. */
  assignee: string | null;
  unread: boolean;
  /** Minutes left to answer within the channel's target; negative when late. Leave out when nothing is owed. */
  replyBy?: number;
  /** Minutes since the last message; the list sorts on it. */
  age: number;
  /** For snoozed conversations: when they come back. */
  wakes?: string;
  items: InboxItem[];
  /** Chat only: what the customer writes back to each of your replies, in order. */
  script?: string[];
}

export interface InboxSavedReply {
  id: string;
  label: string;
  /** `{first}` becomes the customer's first name. */
  text: string;
}

export const SAMPLE_WORKSPACE = "Spokewise Care";

export const SAMPLE_TEAMMATES: InboxTeammate[] = [
  { id: "kal", name: "Kalani Brooks", role: "Care lead", capacity: 8 },
  { id: "tom", name: "Tomas Reyes", capacity: 6 },
  { id: "odi", name: "Odile Martin", capacity: 6 },
  { id: "pri", name: "Priya Anand", capacity: 5, away: "Workshop shift" },
];

export const SAMPLE_TAGS: InboxTag[] = [
  { id: "battery", label: "Battery", tone: "warning" },
  { id: "billing", label: "Billing", tone: "info" },
  { id: "delivery", label: "Delivery", tone: "accent" },
  { id: "access", label: "Lock & app", tone: "neutral" },
  { id: "praise", label: "Kind words", tone: "success" },
  { id: "safety", label: "Safety", tone: "danger" },
];

const STAGES = ["Booked", "Collected", "In workshop", "On its way back"];

export const SAMPLE_CUSTOMERS: InboxCustomer[] = [
  {
    id: "rafael",
    name: "Rafael Okonkwo",
    email: "rafael.ok@mailbox.example",
    city: "Rotterdam",
    localTime: "10:12 AM",
    since: "Aug 2025",
    plan: "Commuter, monthly",
    bike: "Step-through, size M",
    monthly: 39,
    nextCharge: "Jan 3",
    deposit: 150,
    repair: { id: "WS-418", title: "Battery holds 80% after firmware 4.2", stages: STAGES, stage: 1 },
    earlier: [
      { id: "e1", subject: "Bell came loose", when: "Oct 2" },
      { id: "e2", subject: "Switch to the monthly plan", when: "Aug 19" },
    ],
  },
  {
    id: "hana",
    name: "Hana Sato",
    email: "hana.sato@post.example",
    city: "Utrecht",
    localTime: "10:12 AM",
    since: "Nov 2026",
    plan: "Trial, 30 days",
    bike: "Sport frame, size M",
    monthly: 0,
    nextCharge: "Dec 28",
    deposit: 150,
    earlier: [],
  },
  {
    id: "wren",
    name: "Wren Abernathy",
    email: "wren@abernathy.example",
    phone: "+31 6 1288 0431",
    city: "Leiden",
    localTime: "10:12 AM",
    since: "Mar 2024",
    plan: "Family, yearly",
    bike: "Cargo, one size",
    monthly: 64,
    nextCharge: "Mar 1",
    deposit: 300,
    earlier: [{ id: "e3", subject: "Child seat fitting", when: "Jun 11" }],
  },
  {
    id: "mateus",
    name: "Mateus Lima",
    email: "mateus.lima@inbox.example",
    city: "Antwerp",
    localTime: "10:12 AM",
    since: "Feb 2026",
    plan: "Commuter, monthly",
    bike: "Step-through, size L",
    monthly: 39,
    nextCharge: "Dec 21",
    deposit: 150,
    earlier: [{ id: "e4", subject: "Cancel and return the bike", when: "Dec 9" }],
  },
  {
    id: "yusuf",
    name: "Yusuf Demir",
    email: "yusuf.demir@mail.example",
    city: "The Hague",
    localTime: "10:12 AM",
    since: "Sep 2026",
    plan: "Commuter, yearly",
    bike: "Sport frame, size L",
    monthly: 33,
    nextCharge: "Sep 14",
    deposit: 150,
    earlier: [],
  },
  {
    id: "ilse",
    name: "Ilse Vermeer",
    email: "ilse.v@home.example",
    city: "Haarlem",
    localTime: "10:12 AM",
    since: "Dec 2026",
    plan: "Commuter, monthly",
    bike: "Step-through, size S",
    monthly: 39,
    nextCharge: "Jan 15",
    deposit: 150,
    earlier: [],
  },
  {
    id: "grace",
    name: "Grace Mbeki",
    email: "grace.mbeki@studio.example",
    city: "Amsterdam",
    localTime: "10:12 AM",
    since: "May 2025",
    plan: "Commuter, yearly",
    bike: "Sport frame, size S",
    monthly: 33,
    nextCharge: "May 2",
    deposit: 150,
    repair: { id: "WS-402", title: "Rear hub bearing replaced", stages: STAGES, stage: 3 },
    earlier: [{ id: "e5", subject: "Rear wheel clicks when braking", when: "Dec 8" }],
  },
  {
    id: "noah",
    name: "Noah Feldman",
    email: "noah.f@letters.example",
    phone: "+31 6 4410 2297",
    city: "Delft",
    localTime: "10:12 AM",
    since: "Jan 2026",
    plan: "Commuter, monthly",
    bike: "Step-through, size M",
    monthly: 39,
    nextCharge: "Jan 7",
    deposit: 150,
    earlier: [],
  },
  {
    id: "lucia",
    name: "Lucía Paredes",
    email: "lucia.paredes@correo.example",
    city: "Eindhoven",
    localTime: "10:12 AM",
    since: "Jul 2026",
    plan: "Family, monthly",
    bike: "Cargo, one size",
    monthly: 69,
    nextCharge: "Jan 9",
    deposit: 300,
    earlier: [{ id: "e6", subject: "Rain cover for the cargo box", when: "Sep 30" }],
  },
];

export const SAMPLE_CONVERSATIONS: InboxConversation[] = [
  {
    id: "c-418",
    ref: "SW-2091",
    customer: "rafael",
    subject: "Battery stops charging at 80% since the update",
    channel: "email",
    status: "open",
    priority: "high",
    tags: ["battery"],
    assignee: "kal",
    unread: true,
    replyBy: 35,
    age: 6,
    items: [
      { id: "m1", kind: "message", from: "customer", at: "Yesterday, 6:48 PM", text: "Since the app installed the new firmware on Sunday, the battery never goes past 80%. My ride to work is 19 km each way, so I now arrive with about a third left and get home on the last bar.\n\nI tried a full night on the charger and a different socket. Same result." },
      { id: "m2", kind: "message", from: "kal", at: "Today, 8:05 AM", text: "Thanks Rafael, that is useful detail. 4.2 added a storage mode that caps the charge, and it should switch off once you ride. Could you open Settings > Battery in the app and tell me what the Charge limit line says?" },
      { id: "m3", kind: "event", at: "Today, 8:06 AM", text: "Kalani Brooks linked repair WS-418" },
      { id: "m4", kind: "note", by: "tom", at: "Today, 9:20 AM", text: "Workshop has three more bikes on 4.2 doing this. They can roll back the firmware on collection; the courier comes Thursday." },
      { id: "m5", kind: "message", from: "customer", at: "Today, 10:06 AM", text: "It says Charge limit: 80% (storage). There is no switch next to it. Can you turn it off from your side?" },
    ],
  },
  {
    id: "c-422",
    ref: "SW-2104",
    customer: "hana",
    subject: "Swap my trial bike for a bigger frame?",
    channel: "chat",
    status: "open",
    priority: "normal",
    tags: ["delivery"],
    assignee: "kal",
    unread: true,
    replyBy: 9,
    age: 1,
    items: [
      { id: "h1", kind: "event", at: "10:02 AM", text: "Chat started from the Plans page" },
      { id: "h2", kind: "message", from: "customer", at: "10:03 AM", text: "Hi! I'm on day 4 of the trial. The M frame feels cramped, my knees come close to the handlebar." },
      { id: "h3", kind: "message", from: "customer", at: "10:04 AM", text: "Here is how I measured my inseam, 86 cm.", attachments: [{ id: "a1", name: "inseam-measure.jpg", size: "212 KB", kind: "image", alt: "A tape measure held along a leg against a door frame, reading 86 centimetres" }] },
      { id: "h4", kind: "event", at: "10:04 AM", text: "Kalani Brooks picked this up from the Utrecht queue" },
      { id: "h5", kind: "note", by: "odi", at: "10:06 AM", text: "86 cm inseam is a clear L on the sport frame. Utrecht hub has two L frames in stock today." },
      { id: "h6", kind: "message", from: "customer", at: "10:11 AM", text: "Would a swap restart the 30 days, or do I keep the days I have left?" },
    ],
    script: [
      "That works for me. Is tomorrow morning possible? I leave for work at 8.",
      "Perfect, thank you! I'll keep the M ready by the door.",
      "Thanks again, have a nice day.",
    ],
  },
  {
    id: "c-415",
    ref: "SW-2087",
    customer: "mateus",
    subject: "Deposit went back to a card I closed",
    channel: "email",
    status: "open",
    priority: "urgent",
    tags: ["billing"],
    assignee: null,
    unread: true,
    replyBy: -12,
    age: 48,
    items: [
      { id: "t1", kind: "message", from: "customer", at: "Today, 9:22 AM", text: "Your email says the €150 deposit was refunded on Dec 12, but it went to the card I closed in October. My bank says it will bounce back to you. Can you send it to my new account instead?" },
    ],
  },
  {
    id: "c-420",
    ref: "SW-2099",
    customer: "yusuf",
    subject: "Lock code not accepted after phone change",
    channel: "chat",
    status: "open",
    priority: "high",
    tags: ["access"],
    assignee: "tom",
    unread: false,
    replyBy: 4,
    age: 11,
    items: [
      { id: "y1", kind: "message", from: "customer", at: "9:58 AM", text: "New phone, logged in fine, but the lock blinks red when I enter my code. Bike is outside the station and I have a train in 40 minutes." },
      { id: "y2", kind: "message", from: "tom", at: "9:59 AM", text: "On it. Could you hold the lock button for five seconds until it blinks blue? That pairs it with the new phone." },
    ],
    script: ["Blue now and it opened. Thanks, I made the train!"],
  },
  {
    id: "c-419",
    ref: "SW-2095",
    customer: "wren",
    subject: "Pause the cargo bike over January",
    channel: "sms",
    status: "open",
    priority: "low",
    tags: ["billing"],
    assignee: "odi",
    unread: false,
    replyBy: 180,
    age: 95,
    items: [
      { id: "w1", kind: "message", from: "customer", at: "Today, 8:37 AM", text: "Hi, we're away from Jan 4 to Feb 2. Can the family plan pause for those weeks? Happy to keep the bike in our shed." },
    ],
  },
  {
    id: "c-417",
    ref: "SW-2090",
    customer: "noah",
    subject: "Charger hums loudly when plugged in",
    channel: "sms",
    status: "open",
    priority: "high",
    tags: ["battery", "safety"],
    assignee: "pri",
    unread: false,
    replyBy: 52,
    age: 130,
    items: [
      { id: "n1", kind: "message", from: "customer", at: "Today, 8:02 AM", text: "The charger makes a loud humming sound and the brick gets hot. I unplugged it. Is it safe to use?" },
      { id: "n2", kind: "message", from: "pri", at: "Today, 8:10 AM", text: "Please keep it unplugged, Noah. We'll send a new charger today and collect the old one." },
    ],
  },
  {
    id: "c-421",
    ref: "SW-2101",
    customer: "lucia",
    subject: "Can the bike move with us to Groningen?",
    channel: "email",
    status: "open",
    priority: "normal",
    tags: ["delivery"],
    assignee: null,
    unread: false,
    replyBy: 210,
    age: 160,
    items: [
      { id: "l1", kind: "message", from: "customer", at: "Today, 7:31 AM", text: "We're moving north in February. Do you cover Groningen, and can the cargo bike come on the moving truck, or do you swap it there?" },
    ],
  },
  {
    id: "c-412",
    ref: "SW-2079",
    customer: "ilse",
    subject: "Saturday delivery slot",
    channel: "email",
    status: "snoozed",
    priority: "normal",
    tags: ["delivery"],
    assignee: "kal",
    unread: false,
    age: 1300,
    wakes: "Fri 9:00 AM",
    items: [
      { id: "i1", kind: "message", from: "customer", at: "Mon, 4:15 PM", text: "Could the first bike arrive on a Saturday? I work weekdays." },
      { id: "i2", kind: "message", from: "kal", at: "Mon, 5:02 PM", text: "Saturday works in Haarlem. The planner opens Friday morning, and I'll book you first thing." },
    ],
  },
  {
    id: "c-409",
    ref: "SW-2070",
    customer: "grace",
    subject: "The repair was quick, thank you",
    channel: "email",
    status: "done",
    priority: "low",
    tags: ["praise"],
    assignee: "tom",
    unread: false,
    age: 2900,
    items: [
      { id: "g1", kind: "message", from: "customer", at: "Dec 10", text: "Collected Monday, back Wednesday, and it rides silently again. Please thank the workshop." },
      { id: "g2", kind: "message", from: "tom", at: "Dec 10", text: "Passed on, Grace. They were pleased to hear it." },
      { id: "g3", kind: "event", at: "Dec 10", text: "Tomas Reyes marked this done" },
    ],
  },
];

export const SAMPLE_SAVED_REPLIES: InboxSavedReply[] = [
  { id: "collect", label: "Book a collection", text: "Hi {first}, our courier can pick the bike up from your door. Which morning this week suits you, between 8 and 11?" },
  { id: "swap", label: "Frame swap", text: "Good news, {first}: a frame swap keeps your trial days. We bring the new size and take the old one in the same visit." },
  { id: "pause", label: "Pause a plan", text: "Hi {first}, plans can pause for up to eight weeks a year. I have set the pause, and the next charge moves back to match." },
  { id: "refund", label: "Deposit refund", text: "Hi {first}, I have sent the deposit again to the account you gave us. It usually lands in two to three working days." },
];
