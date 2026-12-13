"use client";
/** The face, name and Agent badge every comment block draws for its authors. */

import { Avatar } from "@/components/ui/some-uiux/avatar";
import { cn } from "@/lib/some-uiux/utils";
import { isAgent, type CommentAuthor } from "./comment-types";

/** A person's avatar, or an agent's mark in a round chip. "sm" sits in a thread (24px / 28px), "xs" in a card head (20px). */
export function AuthorMark({ author, size = "sm", className }: { author: CommentAuthor; size?: "xs" | "sm"; className?: string }) {
  if (isAgent(author)) {
    return (
      <span aria-hidden="true" className={cn("flex flex-none items-center justify-center rounded-full bg-background ring-1 ring-foreground/10", size === "sm" ? "size-7" : "size-5", className)}>
        <span className="flex size-[60%] items-center justify-center [&>*]:size-full">{author.icon}</span>
      </span>
    );
  }
  return <Avatar label={author.name} src={author.avatar} icon={author.icon} size={size} decorative className={className} />;
}

/** "Atlas · Planner": the name, then the role muted. */
export function AuthorName({ author, className }: { author: CommentAuthor; className?: string }) {
  return (
    <span className={cn("min-w-0 truncate text-[13px] leading-5", className)}>
      <span className="font-semibold text-foreground">{author.name}</span>
      {author.role && <span className="text-muted-foreground"> · {author.role}</span>}
    </span>
  );
}

export function AgentBadge() {
  return <span className="inline-flex h-[18px] flex-none items-center rounded-[5px] bg-foreground/[0.06] px-1.5 text-[11px] font-medium text-muted-foreground">Agent</span>;
}
