"use client";

import { useRef, useState } from "react";
import { ArrowUp, Reply } from "lucide-react";
import { ReplyPreview, ReplyReference, highlightMessage, useReplyEscape } from "@/components/ui/some-uiux/reply-preview/reply-preview";
import { Button } from "@/components/ui/some-uiux/button";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Reply Preview";
export const flush = true;

interface Msg {
  id: string;
  author: string;
  mine?: boolean;
  text: string;
  replyTo?: string;
}

const FIRST: Msg[] = [
  { id: "a1", author: "Kofi Mensah", text: "The nightly eval on the support set dropped 4 points after yesterday's prompt change. Most misses are refund questions." },
  { id: "a2", author: "Ana Ruiz", text: "I think the new system prompt tells the model to keep answers under 80 words, so it skips the refund window details." },
  { id: "a3", author: "You", mine: true, text: "Let's try a version that keeps the limit but always includes policy numbers.", replyTo: "a2" },
  { id: "a4", author: "Kofi Mensah", text: "Running it now against the same 240 questions. Results in about 12 minutes." },
];

export default function ReplyPreviewExample() {
  const [msgs, setMsgs] = useState(FIRST);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const n = useRef(0);
  const target = msgs.find((m) => m.id === replyTo);

  useReplyEscape(field, !!target, () => setReplyTo(null));

  const startReply = (id: string) => {
    setReplyTo(id);
    field.current?.focus();
  };
  const jump = (id: string) => highlightMessage(document.getElementById(`msg-${id}`));

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    setMsgs((all) => [...all, { id: `n${n.current++}`, author: "You", mine: true, text, replyTo: replyTo ?? undefined }]);
    setDraft("");
    setReplyTo(null);
    requestAnimationFrame(() => list.current?.lastElementChild?.scrollIntoView({ block: "nearest" }));
  };

  return (
    <div className="flex justify-center px-3 py-8 sm:px-6">
      <div className="flex h-[560px] w-full max-w-[600px] flex-col overflow-hidden rounded-2xl border bg-background">
        <ol ref={list} aria-label="Messages" className="su-scroll flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-3 sm:p-4">
          {msgs.map((m) => {
            const quoted = m.replyTo ? msgs.find((x) => x.id === m.replyTo) : undefined;
            return (
              <li
                key={m.id}
                id={`msg-${m.id}`}
                tabIndex={-1}
                className={cn("group/msg flex flex-col gap-1 rounded-xl px-2 py-1.5 outline-none", m.mine ? "items-end" : "items-start")}
              >
                <span className="px-1 text-[11.5px] text-muted-foreground">{m.author}</span>
                <div className={cn("flex max-w-[88%] items-center gap-1", m.mine && "flex-row-reverse")}>
                  <div className={cn("flex min-w-0 flex-col gap-1.5 rounded-2xl px-3 py-2 text-[14px] leading-[21px]", m.mine ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted")}>
                    {m.replyTo && (
                      <ReplyReference
                        author={quoted?.author ?? "Unknown"}
                        text={quoted?.text ?? ""}
                        missing={!quoted}
                        tone={m.mine ? "inverse" : "default"}
                        onClick={() => quoted && jump(quoted.id)}
                      />
                    )}
                    <p className="break-words">{m.text}</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Reply to ${m.author}`}
                    onClick={() => startReply(m.id)}
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground opacity-60 transition-opacity hover:bg-accent hover:text-foreground hover:opacity-100 focus-visible:opacity-100 group-hover/msg:opacity-100 [&_svg]:size-3.5",
                      focusRing,
                    )}
                  >
                    <Reply aria-hidden />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>

        <form
          className="flex flex-col gap-2 border-t p-3"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          {target && (
            <ReplyPreview
              key={target.id}
              author={target.author}
              own={target.mine}
              text={target.text}
              onCancel={() => {
                setReplyTo(null);
                field.current?.focus();
              }}
              onJump={() => jump(target.id)}
            />
          )}
          <div className="flex items-end gap-2">
            <textarea
              ref={field}
              rows={1}
              value={draft}
              aria-label={target ? `Reply to ${target.mine ? "yourself" : target.author}` : "Message"}
              placeholder={target ? "Write a reply…" : "Write a message…"}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              className="max-h-32 min-h-9 flex-1 resize-none rounded-xl border bg-background px-3 py-[7px] text-[14px] leading-5 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25"
            />
            <Button type="submit" size="md" icon={<ArrowUp />} aria-label="Send" disabled={!draft.trim()} className="size-9 rounded-xl" />
          </div>
        </form>
      </div>
    </div>
  );
}
