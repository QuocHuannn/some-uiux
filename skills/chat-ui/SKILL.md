---
name: some-uiux-chat-ui
description: Build an AI chat screen with some-uiux - streaming Markdown answers, a scroller that follows the stream, the agent composer, tool calls, thinking steps, inline approvals and message actions. Use when building or fixing a chat, assistant or copilot UI in a project that uses (or may use) some-uiux.
---

# Chat UI

A chat is five parts that each own one job. Compose them; do not rebuild their behaviour.

| Job | Part | Install |
| --- | --- | --- |
| Follow the stream, let go when the reader scrolls up, keep place when history loads | `MessageScroller` (+ `Viewport`, `Content`, `Item`, `Button`) | `@some-uiux/message-scroller` |
| Render Markdown while tokens arrive, without flicker or raw HTML | `MarkdownStream` | `@some-uiux/markdown-stream` |
| The input: autosize, attachments, model and permission menus, send/stop | `ChatComposer` | `@some-uiux/chat-composer` |
| What the agent did: calls with input/output/error | `ToolCallGroup`, `ToolCallCard` | `@some-uiux/tool-call-card` |
| What the agent is doing before it answers | `ThinkingState`, `ThinkingIndicator` | `@some-uiux/thinking-state` |
| Copy, regenerate, thumbs, read aloud under an answer | `MessageActions` | `@some-uiux/message-actions` |
| A tool call that needs a yes/no | `ApprovalPrompt` | `@some-uiux/approval-prompt` |
| Typing, read receipts, unread divider, jump to latest | `chat-indicators` | `@some-uiux/chat-indicators` |

```bash
npx shadcn@latest add @some-uiux/message-scroller @some-uiux/markdown-stream @some-uiux/chat-composer @some-uiux/tool-call-card @some-uiux/thinking-state @some-uiux/message-actions @some-uiux/approval-prompt @some-uiux/chat-indicators
```

## The screen

Tool calls and approvals live in a run store (see the `some-uiux-agent-run-views` skill); messages keep only the ids of their calls.

```tsx
"use client";
import { useState } from "react";
import { useAgentRun, type AgentRun } from "@/lib/some-uiux/run";
import { ChatComposer, type ComposerMessage } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { MarkdownStream } from "@/components/ui/some-uiux/markdown-stream/markdown-stream";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerViewport,
} from "@/components/ui/some-uiux/message-scroller/message-scroller";
import { MessageActions } from "@/components/ui/some-uiux/message-actions/message-actions";
import { ToolCallGroup } from "@/components/ui/some-uiux/tool-call-card/tool-call-card";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { ThinkingIndicator } from "@/components/ui/some-uiux/thinking-state/thinking-indicator";

interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  streaming?: boolean;
  /** Tool calls made while answering, by span id in the run. */
  calls?: string[];
}

export function Chat({ send }: { send: (text: string, run: AgentRun, update: (m: Message) => void) => Promise<void> }) {
  const run = useAgentRun();
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);

  const upsert = (m: Message) => setMessages((all) => (all.some((x) => x.id === m.id) ? all.map((x) => (x.id === m.id ? m : x)) : [...all, m]));

  const submit = async ({ text }: ComposerMessage) => {
    if (!text.trim()) return;
    upsert({ id: crypto.randomUUID(), role: "user", text });
    setBusy(true);
    try {
      await send(text, run, upsert);
    } finally {
      setBusy(false);
    }
  };

  const last = messages[messages.length - 1];
  return (
    <div className="flex h-dvh flex-col">
      <MessageScroller className="min-h-0 flex-1">
        <MessageScrollerViewport aria-label="Conversation">
          <MessageScrollerContent className="mx-auto w-full max-w-3xl gap-6 px-4 py-6">
            {messages.map((m) => (
              <MessageScrollerItem key={m.id} messageId={m.id} scrollAnchor={m.role === "user"}>
                {m.role === "user" ? (
                  <p className="ml-auto max-w-[80%] rounded-2xl bg-muted px-3.5 py-2">{m.text}</p>
                ) : (
                  <div className="grid gap-3">
                    {m.calls?.length ? <ToolCallGroup run={run} spanIds={m.calls} /> : null}
                    <MarkdownStream text={m.text} streaming={m.streaming} />
                    {!m.streaming && <MessageActions text={m.text} onFeedback={(value, reason) => console.log(m.id, value, reason)} />}
                  </div>
                )}
              </MessageScrollerItem>
            ))}
            {busy && last?.role === "user" && (
              <MessageScrollerItem>
                <ThinkingIndicator label="Thinking" />
              </MessageScrollerItem>
            )}
            <MessageScrollerItem>
              <ApprovalPrompt run={run} history={0} />
            </MessageScrollerItem>
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton aria-label="Jump to the latest message" />
      </MessageScroller>
      <div className="mx-auto w-full max-w-3xl p-3">
        <ChatComposer onSubmit={submit} busy={busy} onStop={() => setBusy(false)} models={[]} apps={[]} folders={[]} />
      </div>
    </div>
  );
}
```

`send` is yours: call your model, append text to the assistant message with `update({ ...m, text, streaming: true })`, emit `span.start` / `span.end` for tool calls into `run` and push their ids into `calls`, and finish with `streaming: false`.

## Showing reasoning

`ThinkingState` shows steps before the answer: `steps` (`{ id, kind: "think" | "search" | "read" | "tool" | "step", title, status?: "running" | "done" | "failed", sources? }`), `status` (`"thinking" | "done" | "stopped" | "failed"`), optional streamed `reasoning` text, and it collapses to "Thought for 12s" when done (`collapseOnDone`).

```tsx
import { ThinkingState } from "@/components/ui/some-uiux/thinking-state/thinking-state";

export function Reasoning({ startedAt }: { startedAt: number }) {
  return (
    <ThinkingState
      status="thinking"
      startedAt={startedAt}
      steps={[
        { id: "s1", kind: "search", title: "Searched the billing docs", status: "done", sources: [{ title: "Refund policy", url: "https://example.com/refunds" }] },
        { id: "s2", kind: "tool", title: "Looking up the invoice", tool: "billing.lookup", status: "running" },
      ]}
    />
  );
}
```

## More parts

More parts: `chat-thread` is a full thread with `ChatMessage` bubbles, day dividers and its own scroll; `message-branches`, `message-edit`, `message-queue`, `regenerate-menu`, `model-picker`, `reasoning-effort`, `stream-status`, `citations` and `grounded-answer` cover the rest.

## Pitfalls

- `ChatComposer` ships demo `models`, `apps` and `folders` as defaults. Pass your own, or empty arrays to hide those menus.
- Keep the scroller's structure: `MessageScroller` > `MessageScrollerViewport` > `MessageScrollerContent` > `MessageScrollerItem`. Mark the user's question `scrollAnchor` so a new answer starts at the top of the screen instead of scrolling past it.
- Give each item a stable `messageId`; do not use the array index.
- `MarkdownStream` renders no raw HTML and filters link targets with `safeLink`. Do not swap in `dangerouslySetInnerHTML` for model output.
- While streaming, update one message in place. Appending a new message per token breaks scroll anchoring and screen-reader output.
- Respect reduced motion in your own streaming: when `matchMedia("(prefers-reduced-motion: reduce)")` matches, show the full answer at once instead of animating words in.
- An answer that needs a person goes through `approval.request` in the run, not a custom confirm dialog: it then shows in `ApprovalPrompt` and any run view.
