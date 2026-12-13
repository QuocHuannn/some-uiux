"use client";

import { Marquee } from "@/components/ui/some-uiux/marquee/marquee";
import { Avatar } from "@/components/ui/some-uiux/avatar";

export const title = "A vertical column";

const QUOTES = [
  { quote: "We moved our support replies to drafts a person approves. The queue is half what it was.", name: "Maya Okafor", role: "Head of Operations, Harbor Lane Studio", src: "/demo/avatars/maya-okafor.svg" },
  { quote: "The approval card made our agents safe to ship. Nobody has to read a log to see what they did.", name: "Theo Lindqvist", role: "Founder, Quillmill", src: "/demo/avatars/theo-lindqvist.svg" },
  { quote: "Our run history finally reads like a story. Product and support look at the same screen.", name: "Priya Raman", role: "Engineering Lead, Northwind Labs", src: "/demo/avatars/priya-raman.svg" },
];

export default function VerticalColumnExample() {
  return (
    <div className="mx-auto w-full max-w-[340px] py-8">
      <Marquee vertical gap={16} label="Customer quotes" controlsLabel="quotes" className="h-[380px]">
        {QUOTES.map((q) => (
          <figure key={q.name} className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
            <blockquote className="text-pretty text-[14px] leading-6 text-foreground">{q.quote}</blockquote>
            <figcaption className="flex items-center gap-3">
              <Avatar label={q.name} size="md" shape="circle" src={q.src} />
              <span className="flex min-w-0 flex-col">
                <span className="text-[13px] font-medium text-foreground">{q.name}</span>
                <span className="truncate text-[12px] text-muted-foreground">{q.role}</span>
              </span>
            </figcaption>
          </figure>
        ))}
      </Marquee>
    </div>
  );
}
