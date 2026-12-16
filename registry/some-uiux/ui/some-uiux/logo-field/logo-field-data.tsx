import type { ReactNode } from "react";

export interface LogoFieldStory {
  /** The headline result, short: "−41%", "6 h", "2.3×". */
  metric: string;
  /** What the metric measures, one line. */
  metricLabel: string;
  quote: string;
  person: { name: string; role: string; avatar?: string };
  /** Link to the full story; shown as the panel's last action. */
  href?: string;
}

export interface LogoFieldBrand {
  id: string;
  name: string;
  /** The mark, drawn at 24 × 24 in `currentColor` (an inline SVG or an img). */
  mark: ReactNode;
  /** Brand colour for the mark. Omit for a mono mark that follows the text colour in both themes. */
  color?: string;
  /** A short line under the name in the story panel ("Joinery, Porto"). */
  sector?: string;
  /** With a story the logo becomes a button that opens it; without one it is a plain list item. */
  story?: LogoFieldStory;
}

const svg = (children: ReactNode) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-full" fill="currentColor">
    {children}
  </svg>
);

const hue = (h: number) => `oklch(0.64 0.16 ${h})`;

export const SAMPLE_BRANDS: LogoFieldBrand[] = [
  {
    id: "fernhollow",
    name: "Fernhollow",
    color: hue(150),
    sector: "Garden furniture, Ghent",
    mark: svg(<path d="M12 2c-4 4-6 8-6 12a6 6 0 0 0 12 0c0-4-2-8-6-12Zm0 6v13M12 12l-3-2M12 15l3-2" stroke="var(--background)" strokeWidth="1.4" />),
    story: {
      metric: "−41%",
      metricLabel: "idle hours on the CNC line",
      quote: "We stopped guessing which bench was free. The plan rebuilds itself when a part runs late, and the night shift trusts it.",
      person: { name: "Ilse Vandamme", role: "Plant manager" },
      href: "#fernhollow",
    },
  },
  {
    id: "brightkiln",
    name: "Brightkiln",
    color: hue(45),
    sector: "Studio ceramics, Leeds",
    mark: svg(<path d="M4 20V10a8 8 0 0 1 16 0v10H4Zm5-3h6v-5a3 3 0 0 0-6 0v5Z" />),
    story: {
      metric: "3 → 1",
      metricLabel: "spreadsheets left for kiln loads",
      quote: "Every firing used to start with a phone call. Now the glaze room sees the load list the moment it is set.",
      person: { name: "Ruth Okafor", role: "Head of production" },
    },
  },
  {
    id: "tidemill",
    name: "Tidemill",
    sector: "Flour mill, Aarhus",
    mark: svg(<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 3v6l4.5 4.5M12 12 7.5 16.5M12 12V6" stroke="var(--background)" strokeWidth="2" strokeLinecap="round" />),
    story: {
      metric: "11 min",
      metricLabel: "to replan a full week of milling",
      quote: "A broken roller used to cost us the afternoon. Now I drag two orders, the rest shuffles and the bakeries get a new time.",
      person: { name: "Mads Kjeldsen", role: "Operations lead" },
    },
  },
  {
    id: "copperleaf",
    name: "Copperleaf",
    color: hue(30),
    sector: "Print shop, Lyon",
    mark: svg(<path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14Zm0 0 8-8" stroke="var(--background)" strokeWidth="1.6" strokeLinecap="round" />),
  },
  {
    id: "kestrel",
    name: "Kestrel Works",
    color: hue(250),
    sector: "Bike frames, Bristol",
    mark: svg(<path d="M2 14 12 4l10 10-4 0-6-6-6 6H2Zm6 2h8l-4 4-4-4Z" />),
    story: {
      metric: "2.3×",
      metricLabel: "frames welded per week",
      quote: "The jigs are the bottleneck, so the plan is built around them. That one change doubled what leaves the door.",
      person: { name: "Tom Ashby", role: "Co-founder" },
      href: "#kestrel",
    },
  },
  {
    id: "lumenfold",
    name: "Lumenfold",
    color: hue(85),
    sector: "Lamp makers, Turin",
    mark: svg(<path d="M12 2 4 12h16L12 2Zm-3 12h6l-1 8h-4l-1-8Z" />),
    story: {
      metric: "98%",
      metricLabel: "orders shipped on the promised day",
      quote: "Customers order a colour we have not mixed yet. Knowing the paint booth slot before we say yes changed the whole conversation.",
      person: { name: "Giulia Ferraris", role: "Customer lead" },
    },
  },
  {
    id: "saltmarsh",
    name: "Saltmarsh Labs",
    color: hue(200),
    sector: "Sensor assembly, Kiel",
    mark: svg(<path d="M2 15c3-3 5-3 8 0s5 3 8 0l4-3v4c-3 3-5 3-8 0s-5-3-8 0l-4 3v-4Zm0-6c3-3 5-3 8 0s5 3 8 0l4-3v4c-3 3-5 3-8 0s-5-3-8 0L2 13V9Z" />),
    story: {
      metric: "0",
      metricLabel: "missed calibration windows since March",
      quote: "Calibration has to happen within six hours of soldering. The schedule knows that rule, so nobody has to remember it at 2 a.m.",
      person: { name: "Henrike Brandt", role: "Quality engineer" },
    },
  },
  {
    id: "orchardline",
    name: "Orchardline",
    color: hue(15),
    sector: "Cider press, Hereford",
    mark: svg(<path d="M12 7c-5-3-9 0-9 5s4 10 9 9c5 1 9-4 9-9s-4-8-9-5Zm0 0c0-2 1-4 3-5" stroke="var(--background)" strokeWidth="1.2" />),
  },
  {
    id: "ironbark",
    name: "Ironbark",
    sector: "Timber frames, Hobart",
    mark: svg(<path d="M4 3h16v4H4V3Zm2 6h12v4H6V9Zm-2 6h16v6H4v-6Z" />),
    story: {
      metric: "6 h",
      metricLabel: "saved on every quote",
      quote: "Quoting meant walking the yard with a clipboard. Now stock and saw time are in one view and the quote writes itself.",
      person: { name: "Lachlan Pryce", role: "Estimator" },
    },
  },
  {
    id: "glasshouse",
    name: "Glasshouse",
    color: hue(175),
    sector: "Plant nursery, Utrecht",
    mark: svg(<path d="M3 21V11l9-8 9 8v10H3Zm4-2h4v-6H7v6Zm6 0h4v-6h-4v6Z" />),
    story: {
      metric: "−27%",
      metricLabel: "plants lost to late repotting",
      quote: "Each bench has its own clock. Seeing them side by side is how we finally caught the trays that always slipped.",
      person: { name: "Femke de Wit", role: "Grower" },
    },
  },
  {
    id: "quillon",
    name: "Quillon",
    color: hue(300),
    sector: "Bookbinders, Kraków",
    mark: svg(<path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4V4Zm16 0h-4a3 3 0 0 0-1 .2V20a2 2 0 0 1 2-2h3V4Z" />),
    story: {
      metric: "4 days",
      metricLabel: "shorter wait for a custom edition",
      quote: "We bind by hand, so the plan has to respect who is good at what. It finally does, and the backlog shows it.",
      person: { name: "Zofia Wrona", role: "Studio owner" },
      href: "#quillon",
    },
  },
  {
    id: "sundial",
    name: "Sundial",
    color: hue(70),
    sector: "Solar fitters, Seville",
    mark: svg(<path d="M12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12Zm-1-5h2v3h-2V1Zm0 19h2v3h-2v-3ZM1 11h3v2H1v-2Zm19 0h3v2h-3v-2Z" />),
  },
  {
    id: "wrenfield",
    name: "Wrenfield",
    color: hue(330),
    sector: "Textile mill, Porto",
    mark: svg(<path d="M3 5h4l2 9 3-9 3 9 2-9h4l-4 14h-3l-2-7-2 7H7L3 5Z" />),
    story: {
      metric: "17",
      metricLabel: "looms planned from one board",
      quote: "Changing a warp takes half a day, so batching colours matters. The board groups them for us and shows the cost of a rush order.",
      person: { name: "Inês Moura", role: "Planning" },
    },
  },
  {
    id: "northgate",
    name: "Northgate",
    sector: "Machine repair, Oulu",
    mark: svg(<path d="M12 2 3 7v10l9 5 9-5V7l-9-5Zm0 4 5 3v6l-5 3-5-3V9l5-3Z" />),
    story: {
      metric: "1 day",
      metricLabel: "from breakdown call to a booked fitter",
      quote: "Customers call when a press stops. We can answer with a time on the first call instead of a promise to call back.",
      person: { name: "Aino Lehtonen", role: "Service desk" },
    },
  },
  {
    id: "blueheron",
    name: "Blue Heron",
    color: hue(235),
    sector: "Letterpress, Halifax",
    mark: svg(<path d="M15 3a3 3 0 0 1 3 3l3 1-3 1-5 8v5h-2v-5H7l-4-3h8l4-7V6a3 3 0 0 1 0-3Z" />),
  },
  {
    id: "pinecrest",
    name: "Pinecrest",
    color: hue(160),
    sector: "Wholesale bakery, Bergen",
    mark: svg(<path d="M12 2 5 11h3l-4 6h6v5h4v-5h6l-4-6h3L12 2Z" />),
    story: {
      metric: "05:40",
      metricLabel: "first van out, every day this year",
      quote: "Ovens, proofers and vans run on one timeline. When dough is slow, the drivers know before they leave home.",
      person: { name: "Sigrid Haugen", role: "Night supervisor" },
    },
  },
  {
    id: "marrow",
    name: "Marrow & Pine",
    color: hue(55),
    sector: "Kitchen fitters, Dublin",
    mark: svg(<path d="M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 3a3 3 0 1 1 6 0 3 3 0 0 1-6 0Z" />),
    story: {
      metric: "−9 days",
      metricLabel: "average fit-out time",
      quote: "Cabinets, worktops and fitters arrive on the same morning now. That used to be luck.",
      person: { name: "Ciarán Doyle", role: "Site lead" },
    },
  },
  {
    id: "driftwood",
    name: "Driftwood",
    sector: "Amplifier builds, Austin",
    mark: svg(<path d="M3 12h3l2-6 3 12 3-9 2 6 2-3h3v2h-2l-3 5-2-6-3 9-3-12-1 3H3v-1Z" />),
  },
];
