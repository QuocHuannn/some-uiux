import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ai-setup-wizard",
  title: "AI Setup Wizard",
  description:
    "One card that takes an admin from nothing to a working assistant in three steps. First they connect the places the answers should come from and watch each one sync, with a running count, a progress line and a button that becomes Cancel, Remove or Retry as the row changes. Then they pick one of three models, a tone and as many as three guardrails. Finally they ask a test question with those unsaved settings; the answer streams in with numbered citations and the sources listed underneath. Turning it on draws a check, summarises the setup and flips the header label from Inactive to Active.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["First-run setup for a support or knowledge assistant", "Connecting knowledge sources before launch", "Picking a model, tone and guardrails", "A self-playing setup clip for a landing page"],
  examples: [
    { title: "AI Setup Wizard", controls: [], registry: ["ai-setup-wizard"] },
    { title: "With handlers", controls: ["Turning on", "Fail the request"], registry: ["ai-setup-wizard", "switch"] },
    { title: "Edge cases", controls: ["Case", "Long text, two sources No logo, audience or suggestions"], registry: ["ai-setup-wizard", "segmented-control"] },
  ],
  registry: ["ai-setup-wizard"],
  props: [
    {
      rows: [
        { name: "featureName", type: "string", default: 'for the sample, "Copperline Assist"', description: "The assistant being switched on, used in the title and the confirmation." },
        { name: "audience", type: "string", default: "the sample help desk", description: "A quiet subtitle, for instance the team that will receive answers. Pass an empty string to drop it." },
        { name: "logo", type: "ReactNode | null", default: "the sample wheel mark", description: "24px mark before the title. null removes it." },
        { name: "sources", type: "WizardSource[]", default: "help center, shared drive, team wiki, solved tickets", description: "Rows for the first step: { id, name, description, total, noun, mark? }, where total and noun drive the running count (\"412 articles\"). Four fit without crowding." },
        { name: "models", type: "WizardModel[]", default: "Lumen 4 Pro, Kestrel K2, Lumen Swift 2", description: "The first three become cards: { id, name, note?, mark? }." },
        { name: "tones", type: "WizardOption[]", default: "Brief, Friendly, Thorough", description: "{ value, label } options for the tone control." },
        { name: "guardrails", type: "WizardGuardrail[]", default: "quote the article, flag low confidence, leave out order numbers", description: "At most three, each drawn as a switch: { id, label, defaultOn? }." },
        { name: "suggestions", type: "string[]", default: "three sample questions", description: "Offered in the test step until the first question is asked." },
        { name: "defaultModelId / defaultTone", type: "string", default: "the first of each", description: "Starting selections." },
        { name: "onConnect", type: "(source, { report, signal }) => Promise<void>", description: "Runs one sync. The row reads Connecting until report(0..1) is first called, then shows the count so far and a progress line. Resolve when it is done; throw to put the message on the row with Retry. Cancel and unmount abort signal. Simulated when left out." },
        { name: "onAsk", type: "(question, { config, signal }) => Promise<WizardAnswer>", description: "Answers a test question with the settings on screen. Return { text, citations: { sourceId, title }[] } with [1], [2] in the text in citation order. Stop aborts signal. Without it only the sample setup answers, and your own has no test question field." },
        { name: "onGoLive", type: "(config, { signal }) => Promise<void>", description: "Switches the assistant on. When it resolves the confirmation appears; when it throws, the footer shows the reason and the button offers another attempt. Without it, going live is simulated." },
        { name: "onStepChange", type: "(step) => void", description: "Receives the step index, 0 to 2, or 3 once the confirmation shows." },
        { name: "onConfigChange", type: "(config) => void", description: "Called with { sources, modelId, tone, guardrails } after a sync finishes or is removed, or a setting changes." },
        { name: "autoPlay", type: "boolean", default: "true for the sample when no handler is passed", description: "Plays the whole setup and starts over while the card is on screen and the tab is visible. The first press or key inside the card stops it. Off with reduced motion." },
        { name: "className", type: "string", description: "Applied to the card, which fills its container up to 600px." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of featureName, audience, sources, models, tones, guardrails or suggestions is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Keeps every step in one grid cell inside a clipped viewport, so the card has one height and steps slide in from the side",
    "Gives each source row one action button whose label tracks the sync (Connect, Cancel, Remove, Retry), so focus never falls out of the row",
    "Uses the same footer button across steps and keeps Back's space when it is hidden; leaving step 2 for step 1 hands focus to that button",
    "Tests with the unsaved settings and only cites sources that are connected",
    "Aborts syncs, the test answer and the go-live request on cancel, Stop or unmount",
    "Runs the self-playing sample on a frame clock that sleeps off screen and in hidden tabs",
  ],
  states: [
    { state: "Step change", moves: "The current step slides 32px out and fades; the next slides in from the other side", timing: "410ms glide curve" },
    { state: "Stepper", moves: "The bar fills from the left and the number turns into a check", timing: "410ms; 180ms swap" },
    { state: "Syncing", moves: "A progress line grows under the row while the count rises", timing: "200ms per report" },
    { state: "Status swap", moves: "Row text and footer text swap with a short rise", timing: "180ms" },
    { state: "Test answer", moves: "A light band crosses the reading label, then 3 to 6 word chunks fade in and the citations follow one by one", timing: "34ms per chunk; 40ms stagger" },
    { state: "Turned on", moves: "A circle and a check draw themselves and the header label changes to Active", timing: "520ms + 320ms" },
    { state: "Reduced motion", moves: "No sliding, drawing or streaming and no self-playing sample; answers appear whole", timing: "0ms" },
  ],
  worksWith: [
    { slug: "ai-feature-launch", title: "AI Feature Launch", note: "Introduces the assistant to the people who will use it once it is live." },
    { slug: "agent-builder", title: "Agent Builder", note: "Goes deeper on instructions, tools and versions after the first setup." },
    { slug: "setup-wizard", title: "Setup Wizard", note: "Handles general multi-step forms with validation and a review step." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each step heading is a button inside an ordered list. aria-current marks where you are, finished steps add \"done\" to their name, and steps you have not reached yet stay disabled. Steps that are not showing are inert and hidden from assistive technology. The model cards form a radio group with one tab stop; the arrow keys move and select.",
        "A polite live region announces each step, every sync result, the test answer and turning it on, and mentions it whenever the built-in sample replaces real calls. Status is never colour alone: synced rows carry a check, errors an alert icon, and the header pairs Inactive or Active with an icon.",
      ],
    },
    {
      title: "Wiring it up",
      paragraphs: [
        "Call report as your sync job makes progress and resolve when it is done. Give citations the same ids as your sources so each one gets the right mark, and keep test answers to about three sentences so the box never scrolls. Pass autoPlay={false} if you wire some handlers but not all.",
      ],
    },
  ],
  whenToUse: [
    "Switching on an answers assistant for a support, sales or internal team, where data, behaviour and a test come before launch.",
    "Walking admins through a copilot's first setup, where sources and guardrails come before anyone else sees it.",
  ],
  whenNotToUse: [
    "Deep agent configuration such as prompts, tools, knowledge files and versions: use [Agent Builder](/docs/agent-builder).",
    "A general form flow with validation and a review step: use [Setup Wizard](/docs/setup-wizard).",
    "Announcing a feature that only needs a switch: use [AI Feature Launch](/docs/ai-feature-launch).",
  ],
};

export default meta;
