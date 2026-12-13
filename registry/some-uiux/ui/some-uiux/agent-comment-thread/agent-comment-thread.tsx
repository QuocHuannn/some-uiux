"use client";
/** @registry name="agent-comment-thread" type="ui" title="Agent comment thread" description="A comment thread with agents in it: @mention an agent, it answers in the thread with numbered sources, a streaming state and Stop." */

import { useRef } from "react";
import { CommentThread, type CommentThreadProps } from "../comment-kit/comment-thread";
import { isAgent, type CommentAuthor } from "../comment-kit/comment-types";

export type { CommentAuthor, CommentData, CommentSource } from "../comment-kit/comment-types";

export interface AgentCommentThreadProps extends Omit<CommentThreadProps, "people"> {
  /** Agents in the thread: kind "agent", a role, and an icon such as modelIcon("atlas"). */
  agents: CommentAuthor[];
  /** People for the @ picker; agents list after them. */
  people?: CommentAuthor[];
  /** A reply mentioned this agent. Start it and add its reply to comments as it streams. */
  onAsk?: (agent: CommentAuthor, body: string, signal: AbortSignal) => void;
  /** Stop pressed on a writing reply; the signal passed to onAsk is aborted too. */
  onStop?: (commentId: string) => void;
}

/** Ids of the agents a stored body (`@[Name](id)`) mentions, in order. */
export function mentionedAgents(body: string, agents: CommentAuthor[]): CommentAuthor[] {
  const ids = [...body.matchAll(/@\[[^\]]+\]\(([^)]+)\)/g)].map((m) => m[1]);
  return [...new Set(ids)].flatMap((id) => agents.filter((a) => a.id === id && isAgent(a)));
}

export function AgentCommentThread({ agents, people = [], onAsk, onStop, onReply, comments, ...rest }: AgentCommentThreadProps) {
  const runs = useRef(new Map<string, AbortController>());

  const reply: CommentThreadProps["onReply"] = onReply
    ? async (body) => {
        const result = onReply(body);
        for (const agent of mentionedAgents(body, agents)) {
          runs.current.get(agent.id)?.abort();
          const ctrl = new AbortController();
          runs.current.set(agent.id, ctrl);
          onAsk?.(agent, body, ctrl.signal);
        }
        await result;
      }
    : undefined;

  const stop = (id: string) => {
    const writer = comments.find((c) => c.id === id)?.author.id;
    if (writer) runs.current.get(writer)?.abort();
    onStop?.(id);
  };

  return <CommentThread {...rest} comments={comments} people={[...people, ...agents]} onReply={reply} onStop={stop} />;
}

export default AgentCommentThread;
