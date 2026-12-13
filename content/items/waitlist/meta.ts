import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "waitlist",
  title: "Waitlist",
  description:
    "A pre-launch waitlist. Before joining: the pitch, the launch date with the days to go, an email field and how many people are already in line. After: your place in line with a progress bar, and a referral link to copy that moves you up for every friend who joins. A card for inside a page, or the whole pre-launch hero.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Pre-launch page", "Early access sign-up", "Beta waitlist with referrals", "Feature waitlist card"],
  examples: [
    { title: "Waitlist", controls: ["State", "New Joined Already on list"], registry: ["waitlist"] },
    { title: "Pre-launch page", controls: [], registry: ["waitlist"] },
  ],
  registry: ["waitlist"],
  props: [
    {
      rows: [
        { name: "onJoin", type: "(email) => Promise<{ position, total?, referralUrl, referrals? }>", description: "Resolve with the spot to show it; reject with an Error (\"already on the list\") to show its message." },
        { name: "defaultSpot", type: "WaitlistSpot", description: "Start joined, for a returning visitor." },
        { name: "launchDate", type: "string (ISO date)", description: "Shown as a date; \"in N days\" is added after mount so server and browser match." },
        { name: "count / faces", type: "number / string[]", description: "People already in line, with up to four initials beside it." },
        { name: "spotsPerReferral", type: "number", default: "25", description: "In the invite line." },
        { name: "variant", type: "\"card\" | \"page\"", default: "\"card\"", description: "card: a bordered card. page: a centred hero with an h1." },
        { name: "eyebrow / title / lead / fineprint / submitLabel", type: "ReactNode / string", default: "\"Join the waitlist\" / \"Join waitlist\"", description: "The copy. eyebrow replaces the launch date pill text." },
      ],
    },
  ],
  handles: [
    "Validates the email, shows a spinner while onJoin runs and ignores repeated submits.",
    "Moves focus to your place in line once you join, and announces it.",
    "Copies the referral link with a confirmation that is announced; the link field selects itself on focus.",
    "Computes the days to go after mount from the reader's clock, so the server markup never disagrees.",
  ],
  states: [
    { state: "Joining", moves: "Spinner on the button", timing: "until the promise settles" },
    { state: "Joined", moves: "Form swaps for the place in line; the bar fills to your position", timing: "200ms, ease out" },
    { state: "Error", moves: "Message under the field; what was typed stays", timing: "instant, announced" },
    { state: "Reduced motion", moves: "The bar is set without a transition", timing: "0ms" },
  ],
  worksWith: [
    { slug: "hero", title: "Hero", note: "A product shot above a card waitlist." },
    { slug: "newsletter", title: "Newsletter", note: "For updates after launch, without a line." },
    { slug: "faq-section", title: "FAQ Section", note: "When do I get in? What does it cost?" },
  ],
  notes: [],
  whenToUse: ["Before launch, to collect demand and order access.", "Gating a beta feature behind invites."],
  whenNotToUse: ["The product is open: use a sign-up form.", "A newsletter with no queue: use [Newsletter](/docs/newsletter)."],
};

export default meta;
