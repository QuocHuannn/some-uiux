import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-monitor",
  title: "Agent Monitor",
  description: "One agent at work, as a card: its current step with a clock and the bill so far, a time strip and the finished steps with each tool's logo, the exact command when it needs your OK, and a small bar when folded.",
  section: "Blocks",
  category: "Operations",
  usedFor: [
    "Watch one agent work",
    "Allow a risky command",
    "Pause or cancel a run",
    "Show run cost live",
    "Summarise a finished run"
  ],
  examples: [
    {
      title: "Agent Monitor",
      controls: [
        "Ask for approval"
      ],
      registry: [
        "agent-monitor"
      ],
    }
  ],
  registry: [
    "agent-monitor"
  ],
  props: [
    {
      rows: [
        {
          name: "state",
          type: "\"running\" | \"paused\" | \"waiting\" | \"finished\" | \"failed\" | \"idle\"",
          default: "from run, else idle",
          description: "Tag colour and what the well shows. waiting turns the well amber and the footer into Decline / Allow."
        },
        {
          name: "agent",
          type: "{ name, role?, model?, icon? }",
          description: "Header. model picks the provider logo (modelIcon); icon overrides it."
        },
        {
          name: "steps",
          type: "{ id, label, kind?, tool?, icon?, state, since?, took?, detail?, output? }[]",
          default: "[]",
          description: "state: queued | running | done | failed. Finished steps list newest first (3 rows, then scroll); every started step gets a bar in the time strip, width ∝ took. tool picks the brand logo, kind a glyph."
        },
        {
          name: "current",
          type: "{ label, tool?, icon?, since? }",
          default: "the running step",
          description: "The live line in the well, with a ticking clock from since."
        },
        {
          name: "since / until / pausedFor",
          type: "epoch ms / epoch ms / ms",
          description: "Run clock: (until ?? now) − since − pausedFor, shown as \"Finished in 19s\". While paused the clock and bars hold."
        },
        {
          name: "cost",
          type: "number | string",
          description: "Numbers go through formatUsd. Shimmers while running."
        },
        {
          name: "ask",
          type: "{ title, command?, tool?, since? }",
          description: "While waiting: the title and the exact command as inline code. since grows the amber wait bar."
        },
        {
          name: "outcome / error",
          type: "{ added?, removed?, files?, note? } / ReactNode",
          description: "Finished: \"+1284 −316 · 42 files · Tagged v3.2.0\". Failed: the error line."
        },
        {
          name: "run / actor",
          type: "AgentRun / string",
          description: "Live from a run: the actor's tasks become steps (the tool it called most gives the logo), its open tool call is the current line, spend is the cost, a pending approval is the ask. Allow / Decline emit approval.resolve. Explicit props still win."
        },
        {
          name: "onAllow / onDecline",
          type: "() => void",
          description: "Allow (⏎) and Decline (Esc) while the card has focus and is waiting - never global. Enter on another control in the card does that control's job."
        },
        {
          name: "onPause / onResume / onCancel / onLog",
          type: "() => void",
          description: "Each button shows only when its handler is given."
        },
        {
          name: "collapsed / defaultCollapsed / onCollapsedChange",
          type: "boolean",
          default: "false",
          description: "Folds into a 40px bar: logo, name, state dot, the tools used, cost. Height animates by grid rows."
        },
        {
          name: "a11y",
          type: "role=group",
          description: "Labelled by the agent's name; state changes and the ask are announced politely. Rows are buttons that open the step's info card; bars do the same with the mouse."
        }
      ]
    }
  ],
  handles: [
    "Shows the agent's name, role and model logo above a well that holds the current step, a run clock and the cost so far.",
    "Runs the clock as until, or now, minus since and pausedFor, so the clock holds while the state is paused.",
    "Draws a time strip with one bar per step and finished steps below it with their tool logos and how long each took.",
    "Asks for permission with the exact command in inline code, and wires Allow to Enter and Decline to Escape through aria-keyshortcuts.",
    "Offers Pause, Resume, Cancel and View log only when you pass the matching handler, and its state label reads Idle, Running, Paused, Needs you, Finished or Failed.",
    "Folds to one line with a state dot through collapsed, and derives every field from an actor in a run when you pass run and actor."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. It paints as it is",
      timing: "none"
    },
    {
      state: "Card collapses or opens",
      moves: "The body folds and fades",
      timing: "280ms, ease out"
    },
    {
      state: "Strip while running",
      moves: "Bars grow with the clock once a second",
      timing: "none"
    },
    {
      state: "Strip after the run",
      moves: "Bars settle to their final length",
      timing: "280ms, ease in-out"
    },
    {
      state: "Step row hover",
      moves: "The row tints",
      timing: "120ms, ease out"
    },
    {
      state: "Chevron flips",
      moves: "It rotates half a turn",
      timing: "180ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Fold, strip and chevron change at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. Allow, Decline, Pause and Cancel are its buttons."
    },
    {
      slug: "kbd",
      title: "Kbd",
      note: "Installed with it. Shows the Enter and Esc keys on Allow and Decline."
    },
    {
      slug: "popover",
      title: "Popover",
      note: "Installed with it. Each step opens an info card with its detail and output."
    },
    {
      slug: "approval-prompt",
      title: "Approval prompt",
      note: "Pairs with it: the monitor holds one agent's ask, the prompt lists every ask in the run."
    }
  ],
  notes: [],
  whenToUse: [
    "Watching one agent at work: current step with a clock and cost, recent steps, and the exact command when it needs your OK.",
    "A side panel or card that folds into a small bar when the user looks elsewhere."
  ],
  whenNotToUse: [
    "Many agents at a glance: use [Agent Fleet](/docs/agent-fleet).",
    "Detailed timing of every call: use [Trace Waterfall](/docs/trace-waterfall)."
  ]
};

export default meta;
