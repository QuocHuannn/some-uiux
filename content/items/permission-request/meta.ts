import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "permission-request",
  title: "Permission Request",
  description: "The card an agent raises in the middle of a run before it executes a command. It shows the exact command and where it runs, the agent's reason, a risk pill, what will change, how much of the budget the run has used and how long the question stays open. The person allows it once, for the session or always (never for a command that cannot be undone), or denies it and sends the agent off to find another way.",
  section: "Blocks",
  category: "Agents",
  usedFor: ["Approving a shell command before an agent runs it", "Saying yes to a file write or a network call", "Checking a hard reset, a dropped table or a force push", "An inline question in a terminal or agent panel", "A run that is low on budget and short on time"],
  examples: [{ title: "Permission Request", controls: ["State", "Deadline", "Content"], registry: ["permission-request"] }],
  registry: ["permission-request"],
  props: [
    {
      rows: [
        { name: "agent / tool", type: "{ name, model?, icon? } / { name, icon? }", description: "Who asks and with which tool. The heading reads \"{agent} wants to use {tool}\" and both glyphs stack in the avatar." },
        { name: "title", type: "ReactNode", default: "built from agent and tool", description: "Replaces the heading." },
        { name: "command / cwd", type: "string / string", description: "The exact command in monospace, wrapping with a toggle and scrolling past about eight lines, and the working directory on a strip above it." },
        { name: "reason / risk / riskNote", type: "ReactNode / \"low\" | \"medium\" | \"high\" / ReactNode", description: "The agent's one-line why, the pill (Allowed by pattern, Needs review or Destructive), and what makes it risky, in amber or red under the command." },
        { name: "pattern", type: "string", default: "the command's leading words", description: "What the session and always scopes would store; their labels name it, e.g. \"Always allow pnpm install\"." },
        { name: "destructive", type: "boolean", default: "false", description: "The command cannot be undone. Only Run once is offered, the actions become Run once, Deny and Deny and ask for a plan, and Enter never allows it." },
        { name: "impact", type: "{ kind: \"diff\", file, lines } | { kind: \"commits\", commits } | { kind: \"paths\", paths }", description: "What changes if it runs: a line-by-line diff, the commits a reset would drop, or the paths it touches. It scrolls in its own frame so the buttons stay in view." },
        { name: "cost", type: "{ spentCents, budgetCents }", description: "A quiet bar with \"$0.51 of $1.00\" under the impact, turning amber at 80% and red past the budget." },
        { name: "expiresAt / now / onExpire", type: "number / number / () => void", description: "When the request lapses, the clock to read it against (leave now out for the wall clock), and a callback fired once when it does. A lapsed card denies itself and says so." },
        { name: "scopes / defaultScope", type: "PermissionScope[] / PermissionScope", default: "once, session, always / the first", description: "Which allowances to offer, bound to keys 1 to 3. A destructive command only ever gets once." },
        { name: "onDecide", type: "(decision, scope) => void", description: "\"allow\" or \"deny\" with the chosen scope. The card then shows a one-line receipt." },
        { name: "onAskForPlan", type: "() => void", description: "The third action on a destructive command: the deny still fires, then this asks the agent to propose a plan rather than retry." },
        { name: "decision", type: "{ decision, scope }", description: "Already settled: only the receipt shows." },
        { name: "pressed", type: "\"allow\" | \"deny\"", description: "Shows that button pressed, for a scripted demo." },
        { name: "hotkeys / autoFocus", type: "\"card\" | \"window\" | false / boolean", default: "\"card\" / false", description: "Enter allows, Escape denies, 1 to 3 pick a scope, while focus is in the card or (window) anywhere on the page. autoFocus focuses the card when it appears." },
      ],
    },
  ],
  handles: [
    "Puts the whole request in one card: who asks, the exact command and its directory, the reason in the agent's words and a risk pill.",
    "Frames the impact (a diff, the commits a reset drops, or the touched paths) and scrolls it inside its own box so the buttons never leave the screen.",
    "Shows the run's spend as a quiet bar under the impact, amber from 80%.",
    "Offers once, this session or always, and removes the stored-pattern scopes entirely for a destructive command.",
    "Binds Enter, Escape and 1 to 3, and makes Enter do nothing on a destructive command.",
    "Counts down to the deadline and denies the request itself when time runs out.",
  ],
  states: [
    { state: "First render", moves: "The card paints in place; nothing animates", timing: "none" },
    { state: "Press a button", moves: "The button dips to 97% and the card switches to its receipt", timing: "180ms, ease out" },
    { state: "Under 30 seconds left", moves: "The countdown turns red", timing: "none" },
    { state: "Deadline reached", moves: "The buttons go and the card reads expired and denied", timing: "0ms" },
    { state: "Reduced motion", moves: "Receipt and pressed shade change at once, with no scale", timing: "0ms" },
  ],
  notes: [
    {
      title: "The destructive rules",
      paragraphs: [
        "A destructive command gets a single scope, once. The session and always options are not rendered at all, not just disabled: a pattern that deletes is not one to keep around.",
        "Deny and Deny and ask for a plan differ: the first ends the request, the second sends the agent back for a safer approach.",
        "Enter allows an ordinary command and does nothing on a destructive one, so the easiest key to hit by accident never runs git reset --hard.",
        "The countdown is binding: at zero the card denies the request, says it expired and calls onExpire so the agent can try something else.",
      ],
    },
  ],
  worksWith: [
    { slug: "approval-prompt", title: "Approval Prompt", note: "For a queue of decisions across many runs rather than one command." },
    { slug: "cost-meter", title: "Cost Meter", note: "The same budget, tracked live for a whole run." },
    { slug: "autonomy", title: "Autonomy", note: "Where the always-allowed patterns end up." },
  ],
  whenToUse: [
    "An agent needs a yes before one exact shell command or tool call, and the person should see the command, why, the risk, the impact and the cost first.",
    "A command that cannot be undone, which must be clicked through deliberately and never allowed with Enter.",
    "A request that should lapse after a while and let the agent move on.",
  ],
  whenNotToUse: [
    "Deciding in advance how much an agent may do on its own per tool: use [Autonomy](/docs/autonomy).",
    "Many pending decisions across runs: use [Approval Prompt](/docs/approval-prompt).",
  ],
};

export default meta;
