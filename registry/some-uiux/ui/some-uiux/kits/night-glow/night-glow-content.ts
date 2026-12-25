import type { FeatureRow } from "../../blocks/marketing/feature-split";
import type { FooterLinkItem } from "../../blocks/marketing/footer-parts";
import type { Testimonial } from "../../blocks/marketing/testimonials";
import type { NavEntry } from "../../blocks/site/site-header";
import type { HeroAuroraBudget, HeroAuroraIncoming, HeroAuroraInvoice, HeroAuroraLabels, HeroAuroraMenuItem } from "../../hero-aurora/hero-aurora-data";

/** Every word and number of the Night Glow page, for a made-up bookkeeping assistant. Replace them with yours. */

export const NAME = "Ledgerlight";
export const COPYRIGHT = `© 2026 ${NAME}`;

/** The main button: in the bar, the hero, beside the price and at the end of the page. */
export const START = { label: "Start free", href: "#start" };
export const SIGN_IN = { label: "Sign in", href: "#sign-in" };

export const NAV: NavEntry[] = [
  { label: "What it does", href: "#what-it-does" },
  { label: "Ask it", href: "#ask" },
  { label: "Price", href: "#price" },
];

/* ── The hero ── */

export const HERO = {
  title: "Talk to your books.",
  /** The end of the headline, in the light. */
  glow: "They answer.",
  text: "Ledgerlight reads every bill as it lands, books it, and tells you where you stand when you ask.",
  /** The second button and its key: the next of INCOMING lands in the window. */
  sample: "Send a sample bill",
  shortcut: "i",
  footnote: "Free for 30 days on your own bills.",
};

/* ── The window in the hero: a list where something new lands, is read, and is filed with its reasons ── */

export const WORKSPACE = "Forsberg";
/** How many are filed when the page opens. */
export const FILED = 9;

/** The sidebar. The first line counts what is being read. */
export const MENU: HeroAuroraMenuItem[] = [{ label: "Inbox" }, { label: "Approvals", count: 4 }, { label: "Vendors" }, { label: "Budgets", count: 4 }];

/** Every other word of the window, some of them only spoken. The ones in braces are filled in from the lists below. */
export const WINDOW: Partial<HeroAuroraLabels> = {
  window: "{product} invoice inbox, sample",
  list: "Invoices",
  counter: "booked since 08:00",
  status: "Auto-booking on",
  reading: "Reading the invoice…",
  matching: "Matching",
  noPo: "No order",
  reasons: "Why it was booked here",
  next: "Next: {approver} approves",
  detail: "Selected invoice, {vendor}",
  arrived: "New invoice from {vendor}, reading.",
  booked: "{vendor} booked to {budget}{po}.",
};

/** Where things are filed. Hues stay between blue and violet, like the rest of the page. */
export const BUDGETS: HeroAuroraBudget[] = [
  { id: "studio", name: "Studio", hue: 292 },
  { id: "software", name: "Software", hue: 272 },
  { id: "travel", name: "Travel", hue: 255 },
  { id: "print", name: "Print", hue: 300 },
];

/**
 * What is in the window already, newest first. Eight fill it; with fewer its lower part is empty. An empty amount or
 * approver ("") is left out.
 */
export const INVOICES: HeroAuroraInvoice[] = [
  { id: "INV-412", vendor: "Halden Paper", ref: "HP-2291", amount: "€684.00", budget: "print", po: "Order 118", approver: "Lena Forsberg", age: "4m", reasons: ["Same price as order 118", "Print is at 41% of its quarter", "Same bank account as last time"] },
  { id: "INV-411", vendor: "Osterby Rail", ref: "T-58820", amount: "€42.00", budget: "travel", approver: "", age: "31m", reasons: ["You said it on the way home", "Matches the Turku meeting in your calendar", "Under €250, so nobody has to approve it"] },
  { id: "INV-410", vendor: "Kiln Street Studios", ref: "0619", amount: "€1,150.00", budget: "studio", approver: "Lena Forsberg", age: "1h", reasons: ["The rent, same day every month", "Up €50 from May, as the lease says"] },
  { id: "INV-409", vendor: "Fontaine Type", ref: "FT-771", amount: "€96.00", budget: "software", approver: "", age: "2h", reasons: ["One licence, for the museum project", "Under €250, so nobody has to approve it"] },
  { id: "INV-408", vendor: "Brae Couriers", ref: "B-3107", amount: "€27.50", budget: "print", approver: "", age: "3h", reasons: ["Delivered the proofs on Monday", "Under €250, so nobody has to approve it"] },
  { id: "INV-407", vendor: "Clearwell Hosting", ref: "CW-19004", amount: "€38.00", budget: "software", approver: "", age: "5h", reasons: ["Same as the last eleven months", "Under €250, so nobody has to approve it"] },
  { id: "INV-406", vendor: "Halden Paper", ref: "HP-2274", amount: "€212.40", budget: "print", po: "Order 117", approver: "", age: "6h", reasons: ["Same price as order 117", "Under €250, so nobody has to approve it"] },
  { id: "INV-405", vendor: "Norrsken Electricity", ref: "88-0412", amount: "€174.20", budget: "studio", approver: "", age: "7h", reasons: ["Within 5% of last month", "Under €250, so nobody has to approve it"] },
];

/** What lands: the first by itself, the next ones with the second button. */
export const INCOMING: HeroAuroraIncoming[] = [
  { vendor: "Marlow & Reed", ref: "MR-0088", amount: "€310.00", budget: "print", approver: "Lena Forsberg", reasons: ["New supplier, so a person looks first", "Their VAT number is valid"] },
  { vendor: "Osterby Rail", ref: "T-58874", amount: "€42.00", budget: "travel", approver: "", reasons: ["The way back from Turku", "Under €250, so nobody has to approve it"] },
];

/* ── What it does ── */

export const WORK = { title: "The dull part, done", lead: "You keep the decisions. It keeps the drawer of receipts." };

/** A bill, and where each part of the booking comes from. */
export const BILL = {
  from: "Halden Paper",
  amount: "€684.00",
  rows: [
    { label: "Booked to", value: "Print" },
    { label: "Belongs to", value: "Order 118" },
    { label: "Pay by", value: "28 June" },
    { label: "VAT", value: "€136.80" },
  ],
};

export const DOUBT = {
  text: "Marlow & Reed is new, and the bill is over €250. I booked it to Print but did not pay it.",
  who: "Waiting for Lena",
};

export const ROWS: Omit<FeatureRow, "media">[] = [
  { title: "It reads the bill, so you don’t", text: "Forward the email or take a photo. Ledgerlight finds the order it belongs to, the budget and the day it is due.", checklist: ["Paper, PDF or a photo of a receipt", "Every number links to where it was read"] },
  { title: "It asks when it is not sure", text: "New supplier, odd amount, no order: it stops and says why. You decide, and it remembers for next time.", checklist: ["Pays by itself up to a limit you set", "Above it, never without your yes"] },
];

/* ── Ask it ── */

export const ASK = {
  title: "Ask it like you would ask a person",
  lead: "It answers from your bank and your bills, and shows which ones.",
  placeholder: "Ask about your money",
  /** For any other question: the page has no answer of its own. */
  sample: "This page is a sample, so the books behind it are too. Start free to ask your own.",
  sources: "Where the answer comes from",
};
export const QUESTION = "Can we afford the big press in July?";
export const ANSWER = "Yes, if the museum pays its €3,000 on time. You have €6,420 today and €3,100 of bills until the end of June. The press is €4,800, which leaves €1,520.";
export const SOURCES = ["Bank, this morning", "7 open bills", "Your invoice to the museum", "Offer for the press"];

/* ── Say it ── */

export const VOICE = { title: "Or say it on the way home", state: "Listening" };
export const SPOKEN = "“Train to Turku, forty-two euros, for the museum.”";
export const REPLY = "Booked to Travel. That leaves €318 for this month.";

/* ── The rest ── */

export const QUOTES_TITLE = "Shoebox, retired";
export const QUOTES: Testimonial[] = [
  { quote: "I say the receipts out loud in the car. By the time I park, they are booked.", name: "Lena Forsberg", role: "Owner", company: "Forsberg Print" },
  { quote: "It stopped a bill we had already paid in March. That was a year of the price.", name: "Idris Vale", role: "Partner", company: "Vale & Mott" },
  { quote: "My accountant asked what had changed. She has nothing left to ask me for.", name: "Noémie Achard", role: "Founder", company: "Atelier Achard" },
];

export const PRICE_TITLE = "One price, all of it";
export const PLAN = {
  name: "Everything",
  description: "For a company of one to twenty",
  price: { amount: "€29", per: "a month" },
  features: ["Bills and receipts, no limit", "Questions by voice or in writing", "A seat for your accountant", "Export to the usual formats"],
};

export const PRICE_NOTES = [
  { title: "Thirty days first", text: "On your own bills, with no card." },
  { title: "No price per person", text: "Bring everyone who ever buys something." },
  { title: "Your books stay yours", text: "Leave whenever you like, and take every file with you." },
];

export const LAST_CALL = { title: "Send it one bill tonight", lead: "See it booked before you close the laptop." };

export const FOOTER: FooterLinkItem[] = [
  { label: "Security", href: "#security" },
  { label: "Help", href: "#help" },
  { label: "Privacy", href: "#privacy" },
];
