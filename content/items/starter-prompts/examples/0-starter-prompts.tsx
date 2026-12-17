"use client";

import { useState } from "react";
import { StarterPrompts, type StarterGroup, type StarterPrompt } from "@/components/ui/some-uiux/starter-prompts/starter-prompts";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Starter Prompts";
export const flush = true;

const G = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** A small ceramics shop's assistant. */
const GROUPS: StarterGroup[] = [
  { id: "buyers", label: "Buyers", icon: <svg {...G}><path d="M2.5 4.25a1.5 1.5 0 0 1 1.5-1.5h8a1.5 1.5 0 0 1 1.5 1.5v5.5a1.5 1.5 0 0 1-1.5 1.5H7l-3 2.5v-2.5a1.5 1.5 0 0 1-1.5-1.5Z" /></svg> },
  { id: "shelf", label: "Shelf", icon: <svg {...G}><path d="M8.6 2.25h4.4a.75.75 0 0 1 .75.75v4.4L7.4 13.75a1 1 0 0 1-1.4 0L2.25 10a1 1 0 0 1 0-1.4Z" /><circle cx="10.75" cy="5.25" r="1" /></svg> },
  { id: "money", label: "Money", icon: <svg {...G}><path d="M2.5 13.5h11M4.5 11V8M8 11V4.5M11.5 11V6.5" /></svg> },
  { id: "word", label: "Promote", icon: <svg {...G}><path d="M2.5 6.5v3h2l4.5 3v-9l-4.5 3Z" /><path d="M11.5 6a2.5 2.5 0 0 1 0 4" /></svg> },
];

const PROMPTS: StarterPrompt[] = [
  { id: "late", group: "buyers", title: "Answer the late-parcel emails", detail: "Three buyers asked where their mugs are", reads: "Inbox", prompt: "Draft a short, warm reply to each of the three buyers asking about late parcels. Check the courier status in Orders first and give each one a real date." },
  { id: "chip", group: "buyers", title: "Handle the chipped bowl", detail: "A photo came in this morning", reads: "Inbox", prompt: "A buyer sent a photo of a chipped serving bowl. Write a reply that apologises, offers a replacement or a refund, and asks which they prefer." },
  { id: "wholesale", group: "buyers", title: "Reply to the café enquiry", detail: "They want 40 cups a quarter", prompt: "A café wants about 40 cups every quarter. Draft a friendly reply with a wholesale price at 30% off retail and a ten-week lead time." },
  { id: "review", group: "buyers", title: "Answer the two-star review", detail: "Glaze colour looked different", prompt: "Write a calm public reply to the two-star review saying the glaze looked darker than the photos. Explain that each firing varies and offer an exchange." },
  { id: "glaze", group: "shelf", title: "Write listings for the new glaze", detail: "Six pieces in sea-green", reads: "Photos", prompt: "Write product listings for the six new sea-green pieces: a title, two sentences on the glaze and the size, and care notes." },
  { id: "low", group: "shelf", title: "Find what is about to sell out", detail: "Fewer than four left", reads: "Orders", prompt: "List every item with fewer than four left in stock, how fast it sold over the last 30 days, and when I would run out." },
  { id: "tags", group: "shelf", title: "Tidy the search tags", detail: "Some items have none", prompt: "Go through the catalogue and suggest five search tags for each item that has fewer than two." },
  { id: "photos", group: "shelf", title: "Pick the cover photos", detail: "Which shot sells each piece", reads: "Photos", prompt: "For each item with more than one photo, pick the one that should lead the listing and say why in one line." },
  { id: "month", group: "money", title: "Sum up November", detail: "Sales, fees and shipping", reads: "Orders", prompt: "Summarise November: revenue, marketplace fees, shipping costs and the three best sellers, compared with October." },
  { id: "price", group: "money", title: "Check my pricing on planters", detail: "Clay costs went up", reads: "Sheets", prompt: "Clay went up 12%. Using the cost sheet, show the margin on each planter now and a price that keeps it above 55%." },
  { id: "fair", group: "money", title: "Was the craft fair worth it?", detail: "Stall fee against sales", reads: "Sheets", prompt: "Compare the stall fee, travel and hours for the December craft fair with what I sold there, and tell me if I should book it again." },
  { id: "letter", group: "word", title: "Draft the winter newsletter", detail: "New glaze, holiday dates", prompt: "Draft a short winter newsletter: the sea-green glaze, last order dates for the holidays and a note about the studio open day." },
  { id: "post", group: "word", title: "Plan a week of posts", detail: "Behind the wheel, kiln day, packing", prompt: "Plan seven short social posts for next week, one a day, about making, the kiln firing and packing orders. Add a caption for each." },
  { id: "thanks", group: "word", title: "Thank this year's regulars", detail: "Buyers with three orders or more", reads: "Orders", prompt: "Find buyers with three or more orders this year and draft a thank-you note with a 10% code for their next order." },
];

export default function StarterPromptsExample() {
  const [loading, setLoading] = useState(false);
  const [fails, setFails] = useState(false);

  const failing = (_: string, { signal }: { signal: AbortSignal }) =>
    new Promise<void>((_resolve, reject) => {
      const t = window.setTimeout(() => reject(new Error("The shop assistant is offline. Try again in a minute.")), 1100);
      signal.addEventListener("abort", () => window.clearTimeout(t));
    });

  return (
    <>
      <div className="grid place-items-center px-3 py-8 sm:px-6 sm:py-12">
        <StarterPrompts
          greeting="Morning, Odile. Where shall we start?"
          description="Ideas from this week in the shop. Each one fills the box below, ready to edit."
          groups={GROUPS}
          prompts={PROMPTS}
          loading={loading}
          onSend={fails ? failing : undefined}
        />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" aria-pressed={loading} className={loading ? PRESSED : UNPRESSED} onClick={() => setLoading((v) => !v)}>
            Loading ideas
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={fails} className={fails ? PRESSED : UNPRESSED} onClick={() => setFails((v) => !v)}>
            Assistant offline
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
