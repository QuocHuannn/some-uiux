import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-comment-thread",
  title: "Agent Comment Thread",
  description: "A comment thread with agents in it. Mention an agent to ask it something or hand it a job, and it answers in the thread with numbered sources, a streaming state that says what it is doing, and Stop.",
  section: "Blocks",
  category: "Agents",
  usedFor: [
    "Asking an agent in a thread",
    "Handing work to an agent",
    "Answers with sources",
    "Review threads with AI"
  ],
  examples: [
    {
      title: "Agent Comment Thread",
      controls: [],
      registry: [
        "agent-comment-thread"
      ],
    }
  ],
  registry: [
    "agent-comment-thread"
  ],
  props: [
    {
      rows: [
        {
          name: "agents",
          type: "CommentAuthor[]",
          description: "Agents in the thread: kind \"agent\", a role, and an icon such as modelIcon(\"atlas\")."
        },
        {
          name: "onAsk",
          type: "(agent, body, signal) => void",
          description: "A reply mentioned this agent. Start it and add its reply to comments as it streams."
        },
        {
          name: "onStop",
          type: "(commentId) => void",
          description: "Stop pressed on a writing reply; the signal passed to onAsk is aborted too."
        },
        {
          name: "comments[].sources",
          type: "{ n, title, href?, meta? }[]",
          description: "The reply's sources; its text marks them [1], [2]."
        },
        {
          name: "comments[].streaming, status",
          type: "boolean, string",
          description: "Still writing, and what it is doing: \"Reading 2 sources\"."
        },
        {
          name: "...",
          type: "CommentThreadProps",
          description: "Everything the Comment thread takes."
        }
      ]
    }
  ],
  handles: [
    "Lists agents after people in the @ picker, and calls onAsk for each agent a reply mentions, with an AbortSignal.",
    "Draws an agent's reply with its mark, an Agent badge and numbered markers that light up their source chips.",
    "Shows a reply that is still writing with a caret, what the agent is doing and Stop, and holds reactions and edits until it is done.",
    "Leaves the agent to you: stream its text into the comments you pass, the thread only draws it."
  ],
  states: [
    {
      state: "First render",
      moves: "Comments sit in place; nothing plays",
      timing: "none"
    },
    {
      state: "Agent starts",
      moves: "The reply slides in with the status chip",
      timing: "180ms ease out"
    },
    {
      state: "Writing",
      moves: "The caret and the status dot pulse",
      timing: "CSS pulse"
    },
    {
      state: "Hover a marker",
      moves: "Its source chip highlights",
      timing: "120ms ease out"
    },
    {
      state: "Reduced motion",
      moves: "No pulse, the reply appears at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "comment",
      title: "Comment",
      note: "The thread it is built on."
    },
    {
      slug: "suggestion-comment",
      title: "Suggestion Comment",
      note: "When the agent proposes a change instead of answering."
    },
    {
      slug: "ai-answer",
      title: "AI Answer",
      note: "A long answer with citations outside a thread."
    },
    {
      slug: "resolve-summary",
      title: "Resolve with Summary",
      note: "Close the thread with what was decided."
    }
  ],
  notes: [],
  whenToUse: [
    "A thread where people @mention an agent to ask a question or hand it a job, and its answer stays next to the discussion.",
    "Review threads where an answer needs its sources shown and checked."
  ],
  whenNotToUse: [
    "Plain discussion between people: use [Comment](/docs/comment).",
    "An agent proposing a text change to apply: use [Suggestion Comment](/docs/suggestion-comment)."
  ]
};

export default meta;
