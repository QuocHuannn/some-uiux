"use client";

import { useState } from "react";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { cn } from "@/lib/some-uiux/utils";

export const title = "An article you can open";
export const flush = true;

const STORIES = [
  { id: "harbour", name: "The harbour that mends its own boats", text: "Three families, one slipway, and a list of jobs chalked on a door since 1968.", by: "Runa Eide", minutes: 9, photo: "Wooden boats tied up at a stone quay in the early morning" },
  { id: "market", name: "What a stallholder knows by ten o’clock", text: "The weather, the football score, and how many leeks will still be there at noon.", by: "Kwame Asante", minutes: 6, photo: "Crates of vegetables under a striped market awning" },
];
const PHOTO: Record<string, string> = { harbour: "harbour-morning", market: "market-stalls" };

export default function AnArticleYouCanOpenExample() {
  const [kept, setKept] = useState<string[]>(["market"]);
  const [opened, setOpened] = useState("");
  return (
    <div className="mx-auto w-full max-w-2xl p-3 sm:py-8">
      <div className="grid gap-4 sm:grid-cols-2">
        {STORIES.map((s) => {
          const saved = kept.includes(s.id);
          return (
            // The title is the link and its ::after covers the card, so the whole card opens it and it is read once.
            <Card
              key={s.id}
              className="relative flex flex-col overflow-hidden transition-colors duration-(--su-dur-fast) hover:border-foreground/25 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-ring has-[a:focus-visible]:outline-solid"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- must work outside Next.js */}
              <img src={`/demo/workspace/${PHOTO[s.id]}.webp`} alt={s.photo} width={1200} height={800} className="aspect-3/2 w-full object-cover" />
              <CardHeader>
                <CardTitle className="text-[17px] text-balance">
                  <a
                    href={`#${s.id}`}
                    className="outline-none after:absolute after:inset-0"
                    onClick={(e) => {
                      e.preventDefault();
                      setOpened(s.name);
                    }}
                  >
                    {s.name}
                  </a>
                </CardTitle>
                <CardDescription>{s.text}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto flex items-center justify-between gap-3 pb-3.5 text-muted-foreground">
                <span>
                  {s.by}, {s.minutes} min
                </span>
                {/* Above the link's cover, so it is its own target. */}
                <Button variant="ghost" size="sm" aria-label={`${saved ? "Kept" : "Keep"}: ${s.name}`} icon={<Bookmark className={cn(saved && "fill-current")} />} className={cn("relative z-10 -mr-3", saved && "text-foreground")} onClick={() => setKept(saved ? kept.filter((k) => k !== s.id) : [...kept, s.id])}>
                  {saved ? "Kept" : "Keep"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
      <p role="status" className="mt-3 min-h-5 px-1 text-[13px] text-muted-foreground">
        {opened && `Opening “${opened}”`}
      </p>
    </div>
  );
}
