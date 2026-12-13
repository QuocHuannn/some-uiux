"use client";

import { useEffect, useRef, useState } from "react";
import { MessageQueue, type QueuedMessage } from "@/components/ui/some-uiux/message-queue/message-queue";
import { ChatComposer } from "@/components/ui/some-uiux/chat-composer/chat-composer";

export const title = "Message Queue";
export const flush = true;

const START: QueuedMessage[] = [
  { id: "q1", text: "Also add a test for expired tokens" },
  { id: "q2", text: "Keep the old cookie name for now, we rename it after the migration" },
  { id: "q3", text: "Then open a pull request with a short description" },
];

/** How long the agent works on each message in this demo. */
const RUN_MS = 7000;

export default function MessageQueueExample() {
  const [running, setRunning] = useState<string | null>("Move session handling onto the new token store");
  const [queue, setQueue] = useState(START);
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState<string[]>([]);
  const nextId = useRef(0);

  // When the current run finishes, the next message in the queue starts (unless the queue is paused).
  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => {
      setDone((d) => [running, ...d].slice(0, 3));
      setRunning(null);
    }, RUN_MS);
    return () => clearTimeout(t);
  }, [running]);
  useEffect(() => {
    if (running || paused || !queue.length) return;
    const [next, ...rest] = queue;
    const t = setTimeout(() => {
      setRunning(next!.text);
      setQueue(rest);
    }, 500);
    return () => clearTimeout(t);
  }, [running, paused, queue]);

  return (
    <div className="flex justify-center px-4 py-10">
      <div className="flex w-full max-w-[600px] flex-col gap-3">
        {done.length > 0 && (
          <ul className="flex flex-col gap-1 px-1 text-[12.5px] text-muted-foreground">
            {done.map((d, i) => (
              <li key={`${d}-${i}`} className="flex items-center gap-2">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5 flex-none text-emerald-600 dark:text-emerald-400">
                  <path d="M3.5 8.5l3 3 6-7" />
                </svg>
                <span className="truncate">Done: {d}</span>
              </li>
            ))}
          </ul>
        )}
        <MessageQueue
          running={running ?? undefined}
          items={queue}
          onItemsChange={setQueue}
          paused={paused}
          onPausedChange={setPaused}
          onSendNow={(m) => {
            setRunning(m.text);
            setQueue((q) => q.filter((x) => x.id !== m.id));
          }}
        />
        <ChatComposer
          placeholder={running ? "Queue a follow-up…" : "Ask the agent…"}
          footer={false}
          attachMenu={false}
          modeMenu={false}
          onSubmit={(msg) => {
            if (!running && !queue.length) setRunning(msg.text);
            else setQueue((q) => [...q, { id: `n${nextId.current++}`, text: msg.text }]);
          }}
        />
      </div>
    </div>
  );
}
