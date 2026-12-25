"use client";

import { useEffect, useState } from "react";
import { PersonalSiteTemplate } from "@/components/ui/some-uiux/blocks/templates/personal-site/personal-site";
import type { Site } from "@/components/ui/some-uiux/blocks/templates/personal-site/personal-site-data";

export const title = "The first week";
export const flush = true;

/** A site that is five days old: four entries, one introduction, no mail list, and nothing that looks empty for it. */
const MIRELA: Site = {
  name: "Mirela Tan",
  what: "Mirela Tan repairs accordions, and has started to write it down.",
  address: "https://mirela.example",
  feed: "https://mirela.example/feed.xml",
  email: "mirela@mirela.example",
  locale: "en-GB",
  topics: [{ id: "bench", label: "The bench" }],
  tellings: [{ id: "me", label: "Me", parts: ["Hello, I’m Mirela.", { open: "accordions" }, { open: "smell" }, { open: "website" }, "That’s all so far."] }],
  entries: [
    {
      slug: "smell",
      day: "2027-01-08",
      kind: "note",
      topics: ["bench"],
      line: "You can tell where an accordion has lived by its smell.",
      body: ["Church halls are candle and floor polish. Pubs are pubs. Once, a very clean one that smelled of oranges, and when I took the bellows off there was a dried peel in every fold.[^1]"],
      notes: { 1: "He’d been a ship’s cook. It kept the moths out, he said." },
    },
    {
      slug: "accordions",
      day: "2027-01-06",
      kind: "piece",
      topics: ["bench"],
      line: "I repair accordions in a garage with good light.",
      body: [
        "People bring them in like cats: wrapped in a blanket, with an apology. “It was my grandfather’s.” “It’s only the one note.” It’s never only the one note.",
        "An accordion is a box of small metal tongues, and air. There are hundreds of tongues, each in a slot a hair wider than itself. When one goes quiet it’s usually dust, and when one goes sour it’s usually somebody who tried to help.",
        { h: "What I do first" },
        "Nothing. I let the owner play. It doesn’t matter how well. You hear which notes they avoid, and that’s the list.",
        "Then I open it, and we both look. I’ve found rice, a bus ticket, a wedding ring, and a letter, which I gave back without reading it.",
        { h: "What I’d like to write here" },
        "One repair at a time, with what I did and what I should have done. There’s very little of that around, and most of it is in people who don’t write things down. I was one of them until Monday.",
      ],
    },
    {
      slug: "website",
      day: "2027-01-05",
      kind: "note",
      topics: ["bench"],
      line: "I made this website instead of cleaning the workshop.",
      body: ["Now I have a website and a workshop nobody should see."],
    },
    { slug: "hello", day: "2027-01-04", kind: "note", topics: ["bench"], line: "Is this on?", body: ["It’s on."] },
  ],
  letters: "If you’ve got an accordion with a problem, tell me which note.",
  small: "Mirela and her garage are made up.",
};

export default function Example() {
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    // Framed by the docs card, or opened on its own: either way the window is the page.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads where it runs on mount
    setWhere(window.self !== window.top || location.pathname.startsWith("/preview/") ? "frame" : "page");
    const root = document.documentElement;
    const read = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  if (where === "frame") return <PersonalSiteTemplate site={MIRELA} storageKey="su:personal-site:first-week" />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="The first week preview" src={`/preview/template-personal-site/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
