import type { ItemMeta } from "@/content/types";
import type { FlowSpec } from "@/app/flows/_lib/spec";

const meta: ItemMeta = {
  slug: "flow-sign-up-and-set-up",
  title: "Sign up and set up flow",
  description: "Create an account with an email code, answer three setup questions, and land on a short checklist. Steps: Sign up, Setup, Checklist.",
  section: "Flows",
  category: "Account flows",
  usedFor: ["Passwordless sign-up", "First-run setup questions", "A checklist on the first screen", "Trial onboarding", "Email code verification"],
  examples: [
    { title: "Sign up", controls: ["Restart"], registry: ["flow-sign-up-and-set-up"] },
    { title: "Setup", controls: ["Restart"], registry: ["flow-sign-up-and-set-up"] },
    { title: "Checklist", controls: ["Restart"], registry: ["flow-sign-up-and-set-up"] },
  ],
  registry: ["flow-sign-up-and-set-up", "auth-card", "setup-wizard", "onboarding-checklist"],
  props: [
    {
      title: "SignUpAndSetUpFlow",
      rows: [
        { name: "onSendCode", type: "(email, { mode, name? }) => Promise<AuthResult>", description: "Sends the sign-up code. `name` is set when the person typed one." },
        { name: "onVerify", type: "(email, code) => Promise<AuthResult>", description: "Checks the code. On { ok: true } the flow moves to setup." },
        { name: "delivery", type: "\"code\" | \"both\"", default: "\"code\"", description: "A code, or a code and a link in the same email." },
        { name: "terms", type: "ReactNode", description: "The terms line under the sign-up button." },
        { name: "initialError", type: "string", description: "An error on the email step from the start, e.g. an expired link." },
        { name: "setupSteps", type: "WizardStep[]", description: "The wizard's steps: your own fields, each with an optional `validate`." },
        { name: "review", type: "WizardReview", description: "A review screen after the last step." },
        { name: "onFinishSetup", type: "() => void | Promise<void>", description: "Saves the answers. When it resolves the flow moves to the checklist." },
        { name: "defaultSetupStep", type: "number", description: "The wizard screen to open on (the review screen is `setupSteps.length`)." },
        { name: "checklist", type: "ChecklistStep[]", description: "First-run steps. You own `done`." },
        { name: "checklistTitle", type: "ReactNode", description: "The checklist's heading." },
        { name: "onStepAction / onDismiss", type: "(id) => void / () => void", description: "A checklist step's button, and dismissing the checklist." },
        { name: "completeTitle / completeDescription", type: "ReactNode", description: "Shown when every checklist step is done." },
        { name: "stage / defaultStage / onStageChange", type: "\"sign-up\" | \"setup\" | \"checklist\"", default: "\"sign-up\"", description: "Controlled or uncontrolled stage." },
      ],
    },
  ],
  handles: [],
  states: [
    { state: "Sign up", moves: "Email first, then a one-time code; an accepted code moves on, a bad or expired one stays with the reason.", timing: "as long as the auth calls take" },
    { state: "Setup", moves: "Setup Wizard, one question per screen with checks, then a review; Finish setup waits for `onFinishSetup`.", timing: "until Finish setup resolves" },
    { state: "Checklist", moves: "Onboarding Checklist with the first steps already ticked; it completes when every step is done.", timing: "as the person works through it" },
  ],
  worksWith: [
    { slug: "auth-card", title: "Auth Card", note: "Sign-up by email code." },
    { slug: "setup-wizard", title: "Setup Wizard", note: "The setup questions and the review." },
    { slug: "onboarding-checklist", title: "Onboarding Checklist", note: "What to do first, on the first screen." },
  ],
  notes: [
    {
      title: "Wiring",
      paragraphs: [
        "Install it with its blocks: `npx shadcn@latest add https://someuiux.ventrarocket.vn/r/flow-sign-up-and-set-up.json`.",
        "Wire `onSendCode` and `onVerify` to your auth backend, `onFinishSetup` to save the wizard's answers, and keep each `checklist[].done` in step with your data. The demo accepts the code 123456.",
      ],
    },
  ],
  whenToUse: ["A new account needs a few answers before its first screen makes sense.", "Sign-up is passwordless, by an emailed code."],
  whenNotToUse: ["Sign-in for people who already have an account: use Auth Card alone.", "Setup takes more than a handful of questions: split it with Onboarding Steps."],
};

export default meta;

export const flow: FlowSpec = {
  order: 10,
  domain: "account",
  blocks: ["auth-card", "setup-wizard", "onboarding-checklist"],
  states: ["empty", "error", "loading", "ready"],
  phone: true,
  steps: [
    { id: "sign-up", label: "Sign up", hint: "Email and a code", caption: "Email first, then a one-time code; an accepted code moves on to setup, a bad or expired one stays here with the reason.", state: "empty", data: ["delivery?", "terms?", "initialError?"], callbacks: ["onSendCode(email, { mode, name })", "onVerify(email, code)"] },
    { id: "setup", label: "Setup", hint: "Three questions", caption: "One question per screen, checked before Next, then a review; Finish setup saves the answers.", state: "ready", data: ["setupSteps", "review?", "defaultSetupStep?"], callbacks: ["onFinishSetup()"] },
    { id: "checklist", label: "Checklist", hint: "First things to do", caption: "The first screen opens on a short checklist with sign-up and setup already ticked.", state: "ready", data: ["checklist", "completeTitle?"], callbacks: ["onStepAction(id)", "onDismiss()"] },
  ],
};
