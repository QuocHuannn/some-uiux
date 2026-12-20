import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "upgrade-gate",
  title: "Upgrade Gate",
  description: "The paywall moment: a locked feature opens a dialog that compares the current and next plan on only the rows that matter, shows the price with a monthly or yearly switch and upgrades in one press. Members who cannot pay ask an admin instead. Comes with a lock badge for locked controls and a dismissible inline upsell card.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["A locked model, feature or limit inside the product", "Asking an admin for a plan change", "A savings upsell on a dashboard", "Marking paid features in menus and settings"],
  examples: [
    {
      title: "Upgrade gate",
      controls: ["Result", "Succeeds Fails", "Viewer", "Admin Member", "Plan", "Back to Starter"],
      registry: ["upgrade-gate"],
    },
    {
      title: "Inline upsell",
      controls: ["Upgrade", "Opens checkout Fails", "Card", "Show again"],
      registry: ["upgrade-gate"],
    },
    {
      title: "Out of minutes",
      controls: ["Result", "Succeeds Fails", "Plan", "Back to Starter"],
      registry: ["upgrade-gate"],
    },
  ],
  registry: ["upgrade-gate"],
  props: [
    {
      title: "UpgradeGate",
      rows: [
        { name: "open / onOpenChange", type: "boolean / (open) => void", description: "Controlled. The gate starts fresh every time it opens; it cannot close while an upgrade is running." },
        { name: "feature", type: "{ name: string; description?: ReactNode }", description: "The locked feature, written as it reads mid-sentence (\"scheduled runs\"): the title reads \"Unlock <name> with <plan>\" and the success button \"Use <name>\"." },
        { name: "current", type: "{ name: string }", description: "The plan the workspace is on." },
        { name: "next", type: "GatePlan", description: "name, price { month, year? } in cents (per seat when seats is set), seats?. Without a year price there is no switch." },
        { name: "rows", type: "GateRow[]", description: "label, current, next (true, false or text like \"1M tokens\"), highlight? for the feature that opened the gate. Three to six read best." },
        { name: "defaultInterval", type: "\"month\" | \"year\"", default: "\"month\"", description: "Where the billing switch starts." },
        { name: "canUpgrade", type: "boolean", default: "true", description: "False for people who cannot change the plan: the main action becomes Ask an admin, with an optional note." },
        { name: "onUpgrade", type: "({ interval, total }) => Promise<{ ok: true } | { ok: false; error }>", description: "Upgrade pressed. An error or a rejection keeps the dialog open with the reason." },
        { name: "onRequest", type: "(note: string) => Promise<GateResult>", description: "Ask an admin pressed, with the note." },
        { name: "onContinue", type: "() => void", description: "After a successful upgrade: \"Use <feature>\" closes the gate and calls it, so the person lands where they were going." },
        { name: "compareHref / paymentNote", type: "string / ReactNode", description: "A link to the full comparison, and a line under the price about the card and proration." },
        { name: "currency / locale", type: "string", default: "\"USD\" / \"en-US\"", description: "Price formatting." },
        {
          name: "usage",
          type: "{ used, limit, unit, resetsOn?, nextLimit? }",
          description:
            "Opt-in, for a gate that opens on a used-up allowance instead of a locked feature: a meter with \"Used up\" (or how much is still available) and used / limit above the rows, the title \"Out of <unit>\" once the limit is reached, a line on when it refills when there is no feature description, and after the upgrade the meter gliding to used of nextLimit.",
        },
      ],
    },
    {
      title: "PlanLock",
      rows: [
        { name: "plan", type: "string", description: "The plan the feature needs, shown beside a lock." },
        { name: "onClick", type: "() => void", description: "Makes the badge a button (usually opening the gate). Without it the badge is a labelled image." },
        { name: "aria-label", type: "string", default: "\"Needs the <plan> plan\"", description: "Name it after the feature when several badges sit on one page." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"sm\"", description: "20px or 24px tall; 28px on touch screens as a button." },
      ],
    },
    {
      title: "UpgradeCard",
      rows: [
        { name: "eyebrow / title / description", type: "string / string / ReactNode", description: "Why upgrading pays off; put the number in the title." },
        { name: "plan", type: "{ name; description?; price; per?; features }", description: "The plan column: price as text, e.g. \"$40\" and \"a seat / month\"." },
        { name: "onUpgrade", type: "() => Promise<GateResult | void>", description: "The main button; it spins while the promise runs and shows { ok: false, error } under itself." },
        { name: "compareHref / onDismiss", type: "string / () => void", description: "A Compare plans link, and a close button; remember the dismissal yourself." },
      ],
    },
  ],
  handles: [
    "Opens on the locked thing itself: a model, a switch, a button. The title names the feature and the plan it needs, the description says what it does.",
    "Compares the two plans on only the rows that matter, with the row of the chosen feature tinted and marked. Included, not included and limits are words for screen readers, not only icons.",
    "Shows the price for every seat with a monthly or yearly switch and the yearly saving, and a note about the card and proration.",
    "Upgrades in one press: the button spins and the dialog stays until the result; a failure shows why and keeps everything, a success says the feature can be used now and offers to go straight to it.",
    "Lets members who cannot pay ask an admin, with an optional note, and confirms that the request went out.",
    "With usage, opens on a limit: an allowance meter that says Used up in words and numbers, and after the upgrade shows how much the new plan leaves.",
    "Marks locked controls with a small lock badge (a button when it opens the gate), and offers an inline upsell card with the saving, the plan and a dismiss button.",
  ],
  states: [
    { state: "Upgrading", moves: "The main button spins and reads Upgrading; Not now and the switch wait", timing: "none" },
    { state: "Failed", moves: "A red alert under the price with the reason", timing: "none" },
    { state: "Upgraded", moves: "The dialog becomes a confirmation; the check pops in and focus moves to the message", timing: "280ms ease out" },
    { state: "Usage meter", moves: "The fill slides to the share used when the gate opens, and from full to the new share after the upgrade; it is moved rather than scaled, so the round cap keeps its shape", timing: "410ms spring" },
    { state: "Member", moves: "The price block becomes a note to admins and the main action reads Ask an admin", timing: "none" },
    { state: "Reduced motion", moves: "The dialog fades without sliding, the check appears without the pop and the meter jumps to its value", timing: "none" },
  ],
  worksWith: [
    { slug: "checkout", title: "Checkout", note: "When no card is on file, send the upgrade to the checkout instead." },
    { slug: "pricing-plans", title: "Pricing Plans", note: "The full comparison behind Compare all plans." },
    { slug: "usage-meter", title: "Usage meter", note: "Its upgrade call to action can open this gate when a limit is hit." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The gate is a native modal dialog: focus starts on the main action, Escape and the backdrop close it, and focus returns to the control that opened it. The comparison is a table with a caption and row headers. PlanLock is a button named after the plan (or your label) so a screen reader hears why the control is locked.",
        "With usage, the allowance is a meter whose value is read in words (\"120 of 120 transcription minutes used\"), and Used up or how much is still available is an icon with words, never colour alone.",
      ],
    },
  ],
  whenToUse: [
    "Someone reaches for a feature their plan does not include, and the next plan is one clear step up.",
    "You know the saving or the gain for this workspace and want to say it once on a dashboard.",
  ],
  whenNotToUse: [
    "Running out of a quota mid-chat: use a quota banner in the conversation.",
    "Choosing between several plans from scratch: use [Pricing Plans](/docs/pricing-plans).",
  ],
};

export default meta;
