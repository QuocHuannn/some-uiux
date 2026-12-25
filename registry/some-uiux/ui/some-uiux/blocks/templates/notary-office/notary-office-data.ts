/** @registry part-of="template-notary-office" */
import type { HolidayHours } from "@/components/ui/some-uiux/opening-hours/opening-hours-utils";
import type { WeeklyHoursRange } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";

/** Money is in cents. Days are "2027-01-07", times "10:30", both on the office's clock. */

export interface Thing {
  id: string;
  text: string;
  hint?: string;
  /** Only for people who have one. It can be ticked, but nothing waits for it. */
  ifAny?: boolean;
  /** The same thing whatever is signed, such as ID: ticked once, ticked everywhere. */
  shared?: boolean;
}

/** One signature line on the last page: somebody who has to be there. */
export interface Signer {
  id: string;
  /** On the "sign here" tab, in a word or two. */
  tab: string;
  role: string;
  /** "guest" is somebody the visitor brings; "staff" works here; "notary" is the notary. */
  who: "guest" | "staff" | "notary";
  /** Filled in already, for the people who work here. */
  name?: string;
  things: Thing[];
  /** False for somebody who has to be there and signs nothing. */
  signs?: boolean;
  /** Signs on another day, so they do not have to come along. */
  later?: boolean;
  /** Has a line only while these answers stand. */
  only?: Answers;
  /** Signs on another day while these answers stand. */
  laterIf?: Answers;
}

export interface PublicFee {
  id: string;
  label: string;
  amount: number;
  source: string;
  /** Paid some other day, if at all: shown, and left out of the total. */
  later?: boolean;
  /** Charged as often as the answer to this question says (`Option.times`). */
  each?: string;
  /** The taxes, by id, that are charged on this as well as on the office's fee, and what it is called in their line. */
  taxed?: { by: string[]; as: string };
}

export interface Option {
  id: string;
  label: string;
  /** Said under the question once this is picked. */
  says?: string;
  fee?: number;
  minutes?: number;
  /** How many this answer stands for, for a fee that is charged by the piece. */
  times?: number;
  signers?: Signer[];
  /** More to bring, by the id of the signer who brings it. */
  things?: Record<string, Thing[]>;
  fees?: PublicFee[];
  /** The law or the office says no. */
  refuse?: { title: string; text: string; source?: string };
}
export interface Question {
  id: string;
  ask: string;
  hint?: string;
  /** The first one stands until another is picked. */
  options: Option[];
}

export interface Rule {
  text: string;
  source: string;
}
export interface Act {
  id: string;
  /** How somebody who has never heard the word would say it. */
  say: string;
  title: string;
  /** What it is, in a sentence or two. */
  about: string;
  /** The sentence above the signatures. */
  attest: string;
  /** The office's fee before tax, and the minutes at the table. */
  fee: number;
  minutes: number;
  /** Working days the office needs before it can be signed. 0: the same day. */
  lead: number;
  /** Said for the working days above. */
  before: string;
  /** Working days after signing until it is finished. */
  done: number;
  after: string;
  /** What the "by when" date is called. */
  deadline: string;
  signers: Signer[];
  questions: Question[];
  fees?: PublicFee[];
  /** Asks for a price and adds property transfer tax. `first` names the question and the answer that make it a first home. */
  transfer?: { ask: string; hint: string; start: number; first: { question: string; option: string } };
  rules: Rule[];
}

export interface Source {
  id: string;
  title: string;
  url: string;
}

export interface Office {
  name: string;
  what: string;
  headline: string;
  lead: string;
  locale: string;
  currency: string;
  timeZone: string;
  /** Where the date line says it was signed. */
  dated: string;
  contact: { phone: string; href: string; email: string; country: string };
  address: { lines: string[]; how: string };
  notary: { name: string; role: string };
  /** The second witness who works here, and when. Left out: visitors bring their own. */
  staff?: { name: string; role: string; hours: WeeklyHoursRange[] };
  hours: WeeklyHoursRange[];
  holidays: HolidayHours[];
  /** Hours before the first appointment that can still be booked today. */
  notice: number;
  /** Days ahead the diary is open. */
  ahead: number;
  /** `label` ends in what it is charged on, so that taxed public fees can be added to it. */
  taxes: { id: string; label: string; share: number; source?: string }[];
  acts: Act[];
  sources: Source[];
  checked: string;
  cannot: string[];
  people: { name: string; line: string }[];
  seal: { top: string; bottom: string };
  small: string;
}

/** Somebody else's appointment, or an hour the second witness is out. */
export interface Busy {
  day: string;
  from: string;
  to: string;
  who?: "notary" | "staff";
}
export interface Slot {
  day: string;
  from: string;
}
export type Answers = Record<string, string>;
export interface BookingRequest {
  act: string;
  answers: Answers;
  slot: Slot;
  minutes: number;
  /** By signer id: everybody who comes along. */
  names: Record<string, string>;
  email: string;
  phone: string;
  note: string;
  total: number;
}
export interface Visit extends BookingRequest {
  reference: string;
}

/* ── The office ── */

const ID: Thing = { id: "id", text: "Two pieces of ID in this name", hint: "One with a photo, both in date: passport, driver’s licence, BC Services Card.", shared: true };
const weekdays = ["mon", "tue", "wed", "thu", "fri"] as const;

export const SOURCES: Source[] = [
  { id: "travel", title: "Government of Canada, Consent letter for children travelling outside Canada", url: "https://travel.gc.ca/travelling/children/consent-letter" },
  { id: "poa", title: "Power of Attorney Act, sections 16 and 17", url: "https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96370_01" },
  { id: "wesa", title: "Wills, Estates and Succession Act, sections 37, 40 and 43", url: "https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/09013_01" },
  { id: "notaries", title: "Notaries Act, section 18", url: "https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96334_01" },
  { id: "registry", title: "Province of British Columbia, Wills Registry", url: "https://www2.gov.bc.ca/gov/content/life-events/death/wills-registry" },
  { id: "apostille", title: "Province of British Columbia, Document authentication fee", url: "https://www2.gov.bc.ca/gov/content/governments/government-id/guide-to-the-authentication-of-documents/fees" },
  { id: "land", title: "Land Title and Survey Authority, Fees as at April 1, 2026", url: "https://ltsa.ca/fees/" },
  { id: "transfer", title: "Province of British Columbia, Property transfer tax", url: "https://www2.gov.bc.ca/gov/content/taxes/property-taxes/property-transfer-tax" },
  { id: "first", title: "Province of British Columbia, First time home buyers’ exemption amounts", url: "https://www2.gov.bc.ca/gov/content/taxes/property-taxes/property-transfer-tax/exemptions/first-time-home-buyers/current-amount" },
  { id: "pst", title: "Province of British Columbia, Bulletin PST 106, Legal Services", url: "https://www2.gov.bc.ca/assets/gov/taxes/sales-taxes/publications/pst-106-legal-services.pdf" },
  { id: "gst", title: "Canada Revenue Agency, GST/HST rates and place-of-supply rules", url: "https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/charge-collect-place-supply.html" },
  { id: "searches", title: "Canada Revenue Agency, Policy Statement P-209R, Lawyers’ disbursements", url: "https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/p-209r/lawyers-disbursements.html" },
  { id: "newhome", title: "Canada Revenue Agency, Memorandum 19.2.1, Residential Real Property, Sales", url: "https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/19-2-1/residential-real-property-sales.html" },
];

export const CONSENT: Act = {
  id: "child",
  say: "My child is travelling without me",
  title: "Consent letter for a child",
  about: "It says that every parent who stays behind knows about the trip and agrees. Canada doesn’t require one, but border officers and airlines can ask for it.",
  attest: "I give my child permission to travel on the dates in this letter.",
  fee: 6000,
  minutes: 15,
  lead: 0,
  before: "Nothing to wait for. It can be signed today if there’s a time.",
  done: 0,
  after: "You take the signed letter with you. It travels with the child, on paper.",
  deadline: "The day they leave",
  signers: [
    {
      id: "you",
      tab: "You",
      role: "Parent who stays behind",
      who: "guest",
      things: [
        ID,
        { id: "trip", text: "Where they’re going, and from when to when", hint: "Flight numbers help, but aren’t needed." },
        { id: "adult", text: "Full name, address and phone of the adult who goes along" },
        { id: "passport", text: "The child’s passport, or a photo of it" },
        { id: "order", text: "Court order or parenting agreement", ifAny: true },
      ],
    },
  ],
  questions: [
    {
      id: "stay",
      ask: "Which parents stay behind?",
      options: [
        { id: "one", label: "Only me" },
        { id: "both", label: "Both of us", fee: 2000, minutes: 5, says: "You both sign. One letter is enough when you come together.", signers: [{ id: "other", tab: "Other parent", role: "The other parent", who: "guest", things: [ID] }] },
      ],
    },
    {
      id: "form",
      ask: "Is the letter written?",
      options: [
        { id: "yes", label: "Yes", says: "The government’s own form is fine.", things: { you: [{ id: "letter", text: "The letter, filled in but not signed" }] } },
        { id: "no", label: "No, please write it", fee: 3500, minutes: 10 },
      ],
    },
  ],
  rules: [
    { text: "Any parent or guardian who isn’t on the trip should sign, separated or not.", source: "travel" },
    { text: "Any adult may witness the letter. The government strongly recommends a notary.", source: "travel" },
    { text: "Brothers and sisters on the same trip can share one letter.", source: "travel" },
  ],
};

export const OATH: Act = {
  id: "oath",
  say: "An office wants me to swear something is true",
  title: "Sworn statement",
  about: "An affidavit or a statutory declaration: you say in writing that something is true, and you say it again out loud in front of a notary. Only you can do that, so nobody can come in your place.",
  attest: "I say that what is written on the pages before this one is true.",
  fee: 5000,
  minutes: 15,
  lead: 0,
  before: "Nothing to wait for, when the wording is there.",
  done: 0,
  after: "You take it with you, signed and sealed.",
  deadline: "The day they want it",
  signers: [
    {
      id: "you",
      tab: "You",
      role: "The person who says it’s true",
      who: "guest",
      things: [ID, { id: "letter", text: "The message that asks for it", hint: "So we can see what they want, and in which words." }],
    },
  ],
  questions: [
    {
      id: "form",
      ask: "Did they give you the wording?",
      options: [
        { id: "yes", label: "Yes", things: { you: [{ id: "pages", text: "Every page of it, not signed", hint: "Read it first. If a sentence isn’t true, it can be changed at the table." }] } },
        { id: "no", label: "No, please write it", fee: 6000, minutes: 15, says: "Bring the facts with dates. We write it while you sit there." },
      ],
    },
    {
      id: "pages",
      ask: "Does something go with it?",
      hint: "Receipts, photos, a contract.",
      options: [
        { id: "no", label: "No" },
        { id: "yes", label: "Yes", fee: 1500, minutes: 5, things: { you: [{ id: "exhibits", text: "What goes with it, printed" }] } },
      ],
    },
  ],
  rules: [{ text: "Notaries in British Columbia may write affidavits and statutory declarations, and take your oath.", source: "notaries" }],
};

export const COPY: Act = {
  id: "copy",
  say: "They want a copy they can trust",
  title: "Certified true copy",
  about: "We hold your original next to the copy and sign that they are the same. It says nothing about whether the original is genuine.",
  attest: "I have compared this copy with the original, and it is the same.",
  fee: 4000,
  minutes: 15,
  lead: 0,
  before: "Nothing to wait for.",
  done: 0,
  after: "You take the copies and your original with you.",
  deadline: "The day they want it",
  signers: [
    {
      id: "you",
      tab: "You",
      role: "Whoever brings the original, and signs nothing",
      who: "guest",
      signs: false,
      things: [
        { id: "original", text: "The original itself", hint: "A scan, a photo or another copy won’t do." },
        ID,
      ],
    },
  ],
  questions: [
    {
      id: "many",
      ask: "How many documents?",
      options: [
        { id: "one", label: "One", times: 1 },
        { id: "two", label: "Two", fee: 1500, times: 2 },
        { id: "three", label: "Three", fee: 3000, minutes: 5, times: 3 },
      ],
    },
    {
      id: "abroad",
      ask: "Is it for another country?",
      options: [
        { id: "no", label: "No" },
        { id: "yes", label: "Yes", says: "Then it often needs an apostille as well, a certificate the province puts on top. You send it to Victoria yourself. They take 2 to 4 weeks, plus the mail.", fees: [{ id: "apostille", label: "Apostille, $20 a document", amount: 2000, source: "apostille", later: true, each: "many" }] },
      ],
    },
  ],
  rules: [{ text: "The province charges $20 for each document it authenticates, and takes 2 to 4 weeks without the mail.", source: "apostille" }],
};

export const POWER: Act = {
  id: "power",
  say: "Somebody should be able to act for me",
  title: "Enduring power of attorney",
  about: "You name a person who may deal with your money and your property, and it keeps working if you can’t decide for yourself any more. That person is called your attorney. They don’t have to be a lawyer.",
  attest: "I name the person below as my attorney, and this stays true if I can no longer decide for myself.",
  fee: 22000,
  minutes: 45,
  lead: 3,
  before: "We write it from what you tell us, and send it to you to read.",
  done: 0,
  after: "You keep the original. Your attorney can use it once they have signed too.",
  deadline: "When you need it",
  signers: [
    {
      id: "you",
      tab: "You",
      role: "The person who gives the power",
      who: "guest",
      things: [
        ID,
        { id: "who", text: "Your attorney’s full legal name, address and phone" },
        { id: "limits", text: "A list of what they may not do", ifAny: true },
      ],
    },
    { id: "attorney", tab: "Attorney", role: "The person who will act for you", who: "guest", things: [ID], laterIf: { come: "later" } },
    { id: "attorney2", tab: "Second attorney", role: "The second person who will act for you", who: "guest", things: [ID], only: { count: "two" }, laterIf: { come: "later" } },
  ],
  questions: [
    {
      id: "count",
      ask: "How many people act for you?",
      options: [
        { id: "one", label: "One" },
        { id: "two", label: "Two", fee: 4000, says: "Think about whether each may act alone, or only both together. We’ll ask." },
      ],
    },
    {
      id: "come",
      ask: "Do they come along?",
      hint: "They have to sign as well before they can act, but not on the same day.",
      options: [
        { id: "yes", label: "Yes", says: "We’ll talk with you alone for the first ten minutes. That’s how we do it here." },
        { id: "later", label: "Another day", says: "They ring us for a day of their own. It’s included." },
      ],
    },
    {
      id: "home",
      ask: "Might they sell or mortgage your home?",
      options: [
        { id: "no", label: "No" },
        { id: "yes", label: "Yes", says: "Then it’s signed the way the Land Title Act asks, and filed when it’s first used.", things: { you: [{ id: "title", text: "A property tax notice for the home" }] }, fees: [{ id: "file", label: "Filing it at the land title office", amount: 3353, source: "land", later: true }] },
      ],
    },
  ],
  rules: [
    { text: "Two witnesses have to watch you sign, or one if that one is a lawyer or a notary. So here, one is enough.", source: "poa" },
    { text: "Your attorney can’t be the witness. Neither can their husband, wife, child or parent, or anybody who works for them.", source: "poa" },
    { text: "Your attorney signs too, in front of a witness, before they can act for you. You don’t have to be there.", source: "poa" },
  ],
};

export const WILL: Act = {
  id: "will",
  say: "I want to say who gets what",
  title: "Will",
  about: "It says who gets what when you die, who sees to it, and who looks after your children if they’re small.",
  attest: "This is my will. I sign it in front of two witnesses, who are here with me now.",
  fee: 35000,
  minutes: 45,
  lead: 5,
  before: "We write it from what you tell us, and send it to you to read.",
  done: 1,
  after: "You take the original home. We tell the Wills Registry where it is, and that’s all the registry knows.",
  deadline: "When you need it",
  signers: [
    {
      id: "you",
      tab: "You",
      role: "The person whose will it is",
      who: "guest",
      things: [
        ID,
        { id: "list", text: "Who gets what, with full legal names" },
        { id: "executor", text: "Name and address of the person who will see to it", hint: "The executor. Ask them first." },
        { id: "old", text: "An earlier will", ifAny: true },
      ],
    },
  ],
  questions: [
    {
      id: "count",
      ask: "How many wills?",
      options: [
        { id: "one", label: "Only mine" },
        {
          id: "two",
          label: "Two that match",
          fee: 21000,
          minutes: 15,
          signers: [{ id: "partner", tab: "Partner", role: "The person whose will is the other one", who: "guest", things: [ID, { id: "list", text: "Their own list, even if it’s the same" }] }],
          fees: [{ id: "notice2", label: "Second notice to the Wills Registry", amount: 1700, source: "registry" }],
        },
      ],
    },
    {
      id: "witness",
      ask: "Who is the second witness?",
      hint: "The notary is the first.",
      options: [
        { id: "staff", label: "Somebody from here", says: "Marek, no charge. He works Tuesday to Friday, nine to three, so that’s when it can be." },
        {
          id: "own",
          label: "I’ll bring one",
          says: "Not somebody who gets anything in the will, and not their husband or wife: the gift to that couple could be void.",
          signers: [{ id: "witness", tab: "Witness", role: "Second witness, 19 or older, who gets nothing in the will", who: "guest", things: [ID] }],
        },
      ],
    },
    {
      id: "wait",
      ask: "Does anybody have to wait for their share?",
      hint: "For example until they’re 30, or a house somebody may live in for life.",
      options: [
        { id: "no", label: "No" },
        { id: "young", label: "Until 25 at most", says: "That we can write." },
        { id: "long", label: "Longer", refuse: { title: "This one is for a lawyer.", text: "A notary in British Columbia may write a will that passes everything on at once, or by the time the youngest of a group is 25. Anything that waits longer, such as a home somebody may live in for life, needs a lawyer. Ask for one who does wills, and take your list along: they’ll need the same things.", source: "notaries" } },
      ],
    },
  ],
  fees: [{ id: "notice", label: "Notice to the Wills Registry", amount: 1700, source: "registry" }],
  rules: [
    { text: "You sign at the end, with two or more witnesses there at the same time. Then they sign, while you’re there.", source: "wesa" },
    { text: "Witnesses have to be 19 or older.", source: "wesa" },
    { text: "What a will gives to a witness, or to a witness’s husband or wife, is void unless a court says otherwise.", source: "wesa" },
  ],
};

export const HOME: Act = {
  id: "home",
  say: "We’ve bought a home",
  title: "Home purchase",
  about: "We search the title, pay the seller out of our trust account, and put your names on the title. The seller has their own notary or lawyer.",
  attest: "We have read the figures on the pages before this one, and we agree to them.",
  fee: 95000,
  minutes: 45,
  lead: 5,
  before: "We search the title, write the transfer and work out what you owe to the cent.",
  done: 2,
  after: "The money and the title change hands on completion day. We ring you when your names are on it.",
  deadline: "Completion day, in your contract",
  signers: [
    {
      id: "you",
      tab: "You",
      role: "Buyer",
      who: "guest",
      things: [
        ID,
        { id: "contract", text: "The contract, with every page and change" },
        { id: "insurance", text: "Home insurance that starts on completion day" },
        { id: "funds", text: "The rest of the money, by bank draft or wire", hint: "We tell you the exact amount two days before. Ring us on this number to check it." },
      ],
    },
  ],
  questions: [
    {
      id: "count",
      ask: "How many names on the title?",
      options: [
        { id: "one", label: "One" },
        { id: "two", label: "Two", signers: [{ id: "second", tab: "Second buyer", role: "Second buyer", who: "guest", things: [ID] }] },
      ],
    },
    {
      id: "loan",
      ask: "Is there a mortgage?",
      options: [
        { id: "yes", label: "Yes", fee: 25000, minutes: 15, things: { you: [{ id: "lender", text: "Name and number of the person at the bank" }] }, fees: [{ id: "charge", label: "Registering the mortgage", amount: 8382, source: "land" }] },
        { id: "no", label: "No" },
      ],
    },
    {
      id: "first",
      ask: "Is it the first home for everybody buying?",
      options: [
        { id: "no", label: "No" },
        { id: "yes", label: "Yes", says: "Then some or all of the tax may fall away. The province also looks at citizenship, how long you’ve lived here and the size of the land. We go through it with you." },
      ],
    },
  ],
  fees: [
    { id: "register", label: "Registering the transfer", amount: 8382, source: "land" },
    { id: "search", label: "Two title searches", amount: 2212, source: "land", taxed: { by: ["gst"], as: "the searches" } },
  ],
  transfer: { ask: "What did you agree to pay?", hint: "For the tax. It stays in this browser.", start: 48500000, first: { question: "first", option: "yes" } },
  rules: [
    { text: "Property transfer tax is 1% of the first $200,000, 2% up to $2,000,000 and 3% above that. Homes over $3,000,000 pay 2% more on the part above.", source: "transfer" },
    { text: "First time buyers who qualify pay no transfer tax up to $500,000, and $8,000 less up to $835,000. The discount shrinks to nothing at $860,000.", source: "first" },
    { text: "GST goes on the title searches, but not on registering the title or on the transfer tax.", source: "searches" },
    { text: "A home bought new from its builder usually has GST on the price too. That isn’t in our sum: ask the builder whether it’s in theirs.", source: "newhome" },
  ],
};

/**
 * British Columbia's statutory holidays through 2027 (https://www2.gov.bc.ca/gov/content/employment-business/employment-standards-advice/employment-standards/statutory-holidays),
 * and the days around Christmas on which the office shuts of its own accord. Easter Monday and Boxing Day are not statutory
 * there. Check yours every autumn.
 */
export const HOLIDAYS: HolidayHours[] = [
  { from: "2026-12-25", to: "2026-12-28", name: "Christmas" },
  { from: "2027-01-01", name: "New Year’s Day" },
  { from: "2027-02-15", name: "Family Day" },
  { from: "2027-03-26", name: "Good Friday" },
  { from: "2027-05-24", name: "Victoria Day" },
  { from: "2027-07-01", name: "Canada Day" },
  { from: "2027-08-02", name: "BC Day" },
  { from: "2027-09-06", name: "Labour Day" },
  { from: "2027-09-30", name: "Truth and Reconciliation" },
  { from: "2027-10-11", name: "Thanksgiving" },
  { from: "2027-11-11", name: "Remembrance Day" },
  { from: "2027-12-24", to: "2027-12-31", name: "Christmas" },
];

export const TAXES: Office["taxes"] = [
  { id: "gst", label: "GST, 5% of our fee", share: 0.05, source: "gst" },
  { id: "pst", label: "PST, 7% of our fee", share: 0.07, source: "pst" },
];

export const OFFICE: Office = {
  name: "Tove Achterberg",
  what: "Notary public in Creston, British Columbia",
  headline: "Who has to sign, and what do they bring?",
  lead: "Say it in your own words. You’ll see the last page of the paper you need, with a line for everybody who has to be there.",
  locale: "en-CA",
  currency: "CAD",
  // Creston keeps one clock all year.
  timeZone: "America/Creston",
  dated: "Creston, British Columbia",
  contact: { phone: "250-555-0143", href: "tel:+12505550143", email: "office@achterberg-notary.example", country: "CA" },
  address: { lines: ["14 Kiln Lane, ground floor", "Creston, British Columbia"], how: "Green door beside the bike shop. No steps, a wide door, and two parking spots at the back." },
  notary: { name: "Tove Achterberg", role: "Notary public, who watches you sign" },
  staff: { name: "Marek Osei", role: "Second witness, from this office", hours: (["tue", "wed", "thu", "fri"] as const).map((day) => ({ day, start: "09:00", end: "15:00" })) },
  hours: [...weekdays.flatMap((day) => [{ day, start: "09:00", end: "12:00" }, { day, start: "13:00", end: day === "thu" ? "18:30" : "16:30" }])],
  holidays: HOLIDAYS,
  notice: 2,
  ahead: 56,
  taxes: TAXES,
  acts: [POWER, WILL, CONSENT, OATH, COPY, HOME],
  sources: SOURCES,
  checked: "25 December 2026",
  cannot: [
    "Take your side in a dispute, or go to court for you.",
    "Tell you whether to sign. We tell you what it does; you decide.",
    "Sign for somebody who isn’t in the room.",
    "Write a will in which somebody has to wait past 25 for their share.",
  ],
  people: [
    { name: "Tove Achterberg", line: "Reads everything out loud before you sign, because people hear what they skip on paper." },
    { name: "Marek Osei", line: "Front desk, second witness, keeper of the good pens. Tuesday to Friday, nine to three." },
  ],
  seal: { top: "TOVE ACHTERBERG", bottom: "NOTARY PUBLIC" },
  small: "Tove Achterberg, her office and its fees are made up, and so is the phone number. The laws, taxes and public fees are real, and linked.",
};
