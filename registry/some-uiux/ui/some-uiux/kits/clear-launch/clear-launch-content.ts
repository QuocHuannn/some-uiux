import type { HeroGlobeMarker } from "../../hero-globe/hero-globe";
import type { FaqItem } from "../../blocks/marketing/faq-section";
import type { FooterLinkColumn } from "../../blocks/marketing/footer-parts";
import type { Logo } from "../../blocks/marketing/logo-cloud";
import type { PricingPlan } from "../../blocks/marketing/pricing-plans-utils";
import type { Stat } from "../../blocks/marketing/stats-band";
import type { Testimonial } from "../../blocks/marketing/testimonials";
import type { NavEntry } from "../../blocks/site/site-header";

/** The words and numbers of the Clear Launch page, for a made-up uptime monitor. Replace them with yours. */

export const NAV: NavEntry[] = [
  { label: "How it works", href: "#how-it-works" },
  { label: "What it watches", href: "#what-it-watches" },
  { label: "Pricing", href: "#pricing" },
  { label: "Questions", href: "#questions" },
];

export const CITIES: HeroGlobeMarker[] = [
  { id: "lisbon", label: "Lisbon", location: [38.7, -9.1], size: 0.045 },
  { id: "stockholm", label: "Stockholm", location: [59.3, 18.1], size: 0.045 },
  { id: "nairobi", label: "Nairobi", location: [-1.3, 36.8], size: 0.045 },
  { id: "mumbai", label: "Mumbai", location: [19.1, 72.9], size: 0.045 },
  { id: "singapore", label: "Singapore", location: [1.35, 103.8], size: 0.045 },
  { id: "hanoi", label: "Hanoi", location: [21, 105.8], size: 0.045 },
  { id: "sydney", label: "Sydney", location: [-33.9, 151.2], size: 0.045 },
  { id: "toronto", label: "Toronto", location: [43.7, -79.4], size: 0.045 },
  { id: "sao-paulo", label: "São Paulo", location: [-23.6, -46.6], size: 0.045 },
];

export const LOGOS: Logo[] = ["Harbourline", "Oatfield", "Kitewood", "Brightwell", "Norrland", "Tern & Co"].map((name) => ({ name }));

/** The checkout's response times from midnight to 8, one every ten minutes, in milliseconds. `null`: no answer. */
export const NIGHT_MS: (number | null)[] = [
  212, 208, 205, 209, 203, 199, 201, 198, 202, 200, 197, 199, 201, 196, 198, 200, 203, 199, 197, 201, 204, 202, 206, 203, 205, 209, 207, 212, 210, 215, 219, 224, 231, 238, 252, 268, 287, null, null, 241, 233, 226, 229, 236, 244, 251, 259, 263,
];

export const TIMELINE = [
  { time: "06:12:08", text: "The checkout stops answering in Lisbon." },
  { time: "06:12:09", text: "Stockholm gets nothing either. Two cities agree, so it counts as down." },
  { time: "06:12:49", text: "The phone rings. Ines is on call this week." },
  { time: "06:31:20", text: "The checkout answers again, in all nine cities." },
];

export const CALL = "“Your checkout is not answering in Lisbon and Stockholm. Press 1 to take it, or 2 to pass it on.”";

export const STATUS_PAGE = [
  { name: "Storefront", note: "No interruption" },
  { name: "Checkout", note: "19 minutes, from 6:12" },
  { name: "Customer sign-in", note: "No interruption" },
];

export const FEATURES = [
  { title: "Checks from nine cities", text: "A page counts as down when two cities agree, so one bad network never wakes you." },
  { title: "Reads the page, not the ping", text: "Say which words must be there. An empty shop that answers 200 is still a broken shop." },
  { title: "Calls the right person", text: "A rota decides who is on call. No answer in five minutes, and the next one rings." },
  { title: "A status page of your own", text: "On your domain, with your logo, updated the moment a check fails." },
  { title: "Certificates and domains", text: "A note thirty days before either runs out, and again at seven." },
  { title: "Planned work", text: "Set a window and the alarms stay quiet until it closes." },
];

export const STATS: Stat[] = [
  { value: 30, suffix: " s", label: "between two checks", detail: "On every paid plan" },
  { value: 9, label: "cities on six continents", detail: "Two have to agree" },
  { value: 41, suffix: " s", label: "from failure to phone call", detail: "Median, last quarter" },
];

export const QUOTES: Testimonial[] = [
  { quote: "It rang at 6:12. We had the checkout back before most of our customers were awake.", name: "Ines Halloran", role: "Operations lead", company: "Oatfield" },
  { quote: "Nobody asks whether the site feels slow today. There is a line, and we look at it.", name: "Tomasz Brandt", role: "Developer", company: "Kitewood" },
  { quote: "The status page saves us about forty emails every time something breaks.", name: "Priya Nandakumar", role: "Support manager", company: "Brightwell" },
];

export const PLANS: PricingPlan[] = [
  { id: "solo", name: "Solo", description: "For one site", price: { amount: "$0", per: "a month" }, cta: { label: "Start free", href: "#start", variant: "secondary" }, features: [{ label: "3 pages" }, { label: "A check every 5 minutes" }, { label: "Email alerts" }] },
  { id: "team", name: "Team", description: "For a shop or a product", badge: "Most teams", featured: true, price: { amount: "$24", per: "a month" }, cta: { label: "Try it for 14 days", href: "#start" }, features: [{ label: "50 pages" }, { label: "A check every 30 seconds" }, { label: "Phone calls and a rota" }, { label: "Status page on your domain" }] },
  { id: "agency", name: "Agency", description: "For other people's sites", price: { amount: "$79", per: "a month" }, cta: { label: "Try it for 14 days", href: "#start", variant: "secondary" }, features: [{ label: "300 pages" }, { label: "Everything in Team" }, { label: "A status page per client" }, { label: "Monthly report by email" }] },
];

export const QUESTIONS: FaqItem[] = [
  { question: "Do I have to install anything?", answer: "No. You give us an address and the words that must be on the page. The first check runs within a minute." },
  { question: "Will the checks slow my site down?", answer: "Each check is one visit. At every 30 seconds that is 2,880 a day, fewer than a small shop sees from search engines." },
  { question: "What happens after the 14 days?", answer: "You choose a plan, or you stay on Solo with your first three pages. We never charge without asking." },
  { question: "Can I check a page behind a sign-in?", answer: "Yes, with a test account. Its password is stored encrypted and used by the checks alone." },
];

export const FOOTER: FooterLinkColumn[] = [
  { title: "Product", links: [{ label: "How it works", href: "#how-it-works" }, { label: "Pricing", href: "#pricing" }, { label: "Status", href: "#status" }] },
  { title: "Help", links: [{ label: "Questions", href: "#questions" }, { label: "Guides", href: "#guides" }, { label: "Contact", href: "#contact" }] },
  { title: "Company", links: [{ label: "About", href: "#about" }, { label: "Privacy", href: "#privacy" }, { label: "Terms", href: "#terms" }] },
];
