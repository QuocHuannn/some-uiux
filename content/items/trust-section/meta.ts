import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "trust-section",
  title: "Trust Section",
  description:
    "Security and compliance proof. On the homepage: the standards you meet as neutral text chips (never certification marks) beside a card of what you do about it, or one centred strip of chips. On a trust page: each standard with its status, controls grouped by area in tabs, where data lives, the subprocessors you use and a form to request the audit report.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Security section on a landing page", "Compliance strip under the hero", "Trust center page", "Security review handout"],
  examples: [
    { title: "Trust section", controls: [], registry: ["trust-section"] },
    { title: "Strip", controls: [], registry: ["trust-section"] },
    { title: "Trust center", controls: ["Request", "Succeeds Fails"], registry: ["trust-section"] },
  ],
  registry: ["trust-section"],
  props: [
    {
      title: "TrustSection",
      rows: [
        { name: "standards", type: "{ name, status?, detail? }[]", description: "status: \"compliant\" (default), \"in-progress\" or \"planned\". Names must be unique." },
        { name: "points", type: "{ title, description }[]", description: "Split: what you do about it, in a card beside the chips. Two to four." },
        { name: "variant", type: "\"split\" | \"strip\"", default: "\"split\"", description: "split: heading, chips and action beside the points. strip: one centred row of chips." },
        { name: "action", type: "MarketingAction", description: "\"Visit the trust center\"." },
        { name: "eyebrow / title / lead / spacing", type: "ReactNode / \"default\" | \"tight\"", description: "The heading and padding, as in the other marketing sections." },
      ],
    },
    {
      title: "TrustCenter",
      rows: [
        { name: "standards", type: "ComplianceStandard[]", description: "Cards with the status as text and the detail line." },
        { name: "areas", type: "{ area, controls: { name, description?, inPlace? }[] }[]", description: "One tab per area with its count. inPlace false reads \"Planned\"." },
        { name: "regions", type: "{ name, detail?, isDefault? }[]", description: "Where data can live." },
        { name: "subprocessors / subprocessorNote", type: "{ name, purpose, location }[] / ReactNode", description: "A table that scrolls sideways inside its own frame on a phone." },
        { name: "onRequestReport", type: "(email) => Promise<void>", description: "Shows the request form. Resolve for the thanks; reject with an Error to show its message." },
        { name: "reportName / contact", type: "string / MarketingAction", default: "\"audit report\"", description: "The report's name in the form title, and a contact link beside it." },
      ],
    },
  ],
  handles: [
    "Draws every standard as plain text with a shield (compliant) or a clock and a dashed border (in progress, planned); the status is in the text, never colour alone.",
    "Validates the work email before calling onRequestReport, shows a spinner while it runs and announces the result.",
    "Shows the rejection's message next to the field and keeps what was typed.",
    "Makes the subprocessors table a focusable region that scrolls sideways on narrow screens, so the page never does.",
  ],
  states: [
    { state: "Request, sending", moves: "Button shows a spinner and aria-busy", timing: "until the promise settles" },
    { state: "Request, sent", moves: "The form is replaced by the confirmation", timing: "instant, announced" },
    { state: "Request, failed", moves: "The message appears under the field", timing: "instant, announced" },
  ],
  worksWith: [
    { slug: "logo-cloud", title: "Logo Cloud", note: "Customer logos, then the standards that let them buy." },
    { slug: "faq-section", title: "FAQ Section", note: "Security questions procurement always asks." },
    { slug: "compare-page", title: "Compare Page", note: "Security rows in the comparison table." },
  ],
  notes: [
    {
      title: "Marks and claims",
      paragraphs: [
        "Certification marks belong to their bodies and auditors, with their own usage rules. Text chips say the same thing without a licence, and look consistent in light and dark.",
        "List a standard as compliant only with a current report or certificate; use \"In progress\" until then.",
      ],
    },
  ],
  whenToUse: ["Buyers in regulated industries reach the page.", "Sales keeps answering the same security questionnaire."],
  whenNotToUse: ["You have no audit yet: say what you do (points) without chips.", "A product settings page for security controls: use account security blocks."],
};

export default meta;
