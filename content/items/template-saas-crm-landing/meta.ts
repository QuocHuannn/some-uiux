import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-saas-crm-landing",
  title: "SaaS CRM Landing",
  description: "A cobalt and white landing page for a sales CRM, light or dark. The rounded cobalt hero takes a work email and frames a working dashboard: KPIs, a pipeline chart that reads out the month under the pointer, a progress ring and a leads table you filter by stage or search. A moving logo strip, two feature cards with a 7, 30 or 90 day switch, monthly or annual pricing, six benefits, a three-tone testimonial wall, questions and a dark closing banner follow.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A CRM or sales tool page", "A hero that is the working product", "Monthly or annual seat pricing", "A testimonial wall and FAQ", "A brand-swappable template in light and dark"],
  examples: [{ title: "SaaS CRM Landing", controls: [], registry: ["template-saas-crm-landing"] }],
  registry: ["template-saas-crm-landing"],
  props: [
    {
      rows: [
        { name: "brand", type: "string", default: "\"Pipewise\"", description: "Name in the header, the dashboard, the copy and the footer." },
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "auto follows the host page; light or dark keeps one." },
        { name: "className", type: "string", description: "Classes for the page root." },
        { name: "CONFIG", type: "saas-crm-landing.tsx", description: "Every word, the dashboard numbers and chart series, the periods, accounts, plans, benefits, quotes, questions and footer, at the top of the file. The leads are LEADS just below it." },
        { name: "filterLeads, linePath, annualMonthly", type: "saas-crm-landing-utils.ts", description: "The leads in a stage that match a search, a smooth SVG line through a series, and the yearly price per month after the discount." },
      ],
    },
  ],
  handles: [
    "Lays out a whole page in one component: cobalt hero with a live dashboard, logo strip, features, pricing, benefits, testimonials, FAQ, a closing banner and the footer.",
    "Checks the work email in the hero and the footer, says what is wrong, and confirms where the link went.",
    "Filters the leads table by stage and by name, company or email, with an empty row when nothing matches.",
    "Reads out the closed revenue of the month under the pointer on the pipeline chart.",
    "Switches the analytics card between 7, 30 and 90 days, and the plans between monthly and annual prices.",
  ],
  states: [
    { state: "First render", moves: "Everything is drawn; only the logo strip moves", timing: "none" },
    { state: "Filter or search leads", moves: "Rows filter at once", timing: "instant" },
    { state: "Point at the chart", moves: "The marker and label follow the month", timing: "instant" },
    { state: "FAQ", moves: "One answer opens at a time", timing: "accordion" },
    { state: "Reduced motion or ?still=1", moves: "The logo strip stands still", timing: "0ms" },
  ],
  worksWith: [{ slug: "accordion", title: "Accordion", note: "Installed with it. The questions." }],
  notes: [{ title: "Name", paragraphs: ["Named template-saas-crm-landing because the kit already ships an older template-saas-landing block without a docs page."] }],
  whenToUse: [
    "A B2B SaaS or CRM page that sells by showing the product working in the hero.",
    "A conventional, conversion-shaped page: signup, proof, features, pricing, reviews, FAQ, closing call.",
  ],
  whenNotToUse: [
    "A developer API that sells on latency: use [Aurora Inference Landing](/docs/template-aurora-landing).",
    "A calm consumer product: use [Meadow Journal Landing](/docs/template-meadow-landing).",
  ],
};

export default meta;
