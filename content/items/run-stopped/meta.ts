import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  "slug": "run-stopped",
  "title": "Run Stopped",
  "description": "How an agent turn ended when it did not finish: why it stopped (you, the length limit, the step limit, a timeout, a policy, a full context) with the actions that fit each reason, and a retryable error row that knows rate limits, overload, network, server and key errors.",
  "section": "Blocks",
  "category": "Chat",
  "usedFor": [
    "Agents with step or time budgets",
    "Explaining a stop instead of a bare Continue",
    "Provider errors with a retry countdown and a request id for support"
  ],
  "examples": [
    {
      "title": "Run Stopped",
      "controls": [],
      "registry": [
        "run-stopped",
        "chat-thread"
      ],
    },
    {
      "title": "Every reason and error",
      "controls": [],
      "registry": [
        "run-stopped"
      ],
    }
  ],
  "registry": [
    "run-stopped"
  ],
  "props": [
    {
      "title": "RunStopped",
      "rows": [
        {
          "name": "reason",
          "type": "\"user\" | \"length\" | \"steps\" | \"timeout\" | \"policy\" | \"context\"",
          "description": "Why the turn ended early. Sets the chip, the explanation and which actions show."
        },
        {
          "name": "tokens / steps / maxSteps / elapsedMs",
          "type": "number",
          "description": "Facts in the chip row: \"4,096 tokens · 25 of 25 steps · after 2m 14s\"."
        },
        {
          "name": "detail",
          "type": "ReactNode",
          "description": "Replaces the default explanation."
        },
        {
          "name": "onContinue / onRegenerate / onDiscard",
          "type": "() => void",
          "description": "Continue shows for user, length, steps and timeout; Regenerate for all but context."
        },
        {
          "name": "onRaiseLimit / raiseLabel",
          "type": "() => void / string",
          "description": "Steps or length: allow more and go on."
        },
        {
          "name": "onEdit",
          "type": "() => void",
          "description": "Policy: edit the request."
        },
        {
          "name": "onNewChat",
          "type": "() => void",
          "description": "Context full: start a new chat with a summary."
        }
      ]
    },
    {
      "title": "RunError",
      "rows": [
        {
          "name": "kind",
          "type": "\"rate-limit\" | \"overloaded\" | \"network\" | \"server\" | \"auth\"",
          "description": "Sets the default headline and explanation."
        },
        {
          "name": "title / detail",
          "type": "ReactNode",
          "description": "Replace the defaults."
        },
        {
          "name": "retryAt / attempt / maxAttempts",
          "type": "epoch ms / number / number",
          "description": "A scheduled retry counts down (\"retrying in 12s\"); Retry then reads Retry now."
        },
        {
          "name": "retrying",
          "type": "boolean",
          "description": "A quiet in-progress line instead of the panel."
        },
        {
          "name": "requestId",
          "type": "string",
          "description": "Shown with a copy button, for support."
        },
        {
          "name": "onRetry / onSwitchModel / onFix / onDismiss",
          "type": "() => void",
          "description": "Each shows its button; switchLabel and fixLabel rename the last two."
        }
      ]
    }
  ],
  "handles": [
    "Names the stop reason in a chip with facts (tokens, steps, time) and a plain explanation.",
    "Shows only the actions that make sense: no Continue after a policy stop, a new chat when the context is full.",
    "Turns a failed turn into a red row with the error type, a retry countdown, attempts, a copyable request id and Retry / another model.",
    "Switches to a quiet Retrying line while a retry runs."
  ],
  "states": [
    {
      "state": "Error appears",
      "moves": "Fades in",
      "timing": "180ms, ease out"
    },
    {
      "state": "Retrying",
      "moves": "The retry arrow turns",
      "timing": "1s loop"
    },
    {
      "state": "Reduced motion",
      "moves": "Everything still",
      "timing": "0ms"
    }
  ],
  "worksWith": [
    {
      "slug": "stream-status",
      "title": "Stream Status",
      "note": "The live line while a reply streams; this footer is the after-the-fact explanation."
    },
    {
      "slug": "regenerate-menu",
      "title": "Regenerate Menu",
      "note": "Pair with onSwitchModel to pick the other model."
    },
    {
      "slug": "chat-thread",
      "title": "Chat Thread",
      "note": "Place it under the assistant message it ended."
    }
  ],
  "notes": [
    {
      "title": "Accessibility",
      "paragraphs": [
        "- The stop footer is a group named by its reason; the error row's headline and explanation are role=\"alert\"; the countdown is shown but not announced, and the alert says once that it will retry automatically.",
        "- The retrying line is a polite status; the copied request id is announced.",
        "- Reasons and errors always have words and an icon, not colour alone."
      ]
    }
  ],
  "whenToUse": [
    "Agents and long replies that can end for more reasons than \"done\"."
  ],
  "whenNotToUse": [
    "A plain chat that only ever stops when the user presses Stop: [Stream Status](/docs/stream-status) covers that in one line."
  ]
};

export default meta;
