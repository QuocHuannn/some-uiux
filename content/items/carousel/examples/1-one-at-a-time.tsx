import { AlignLeft, Filter, PenLine } from "lucide-react";
import { Carousel } from "@/components/ui/some-uiux/carousel/carousel";

export const title = "One at a time";

const SLIDES = [
  { icon: AlignLeft, title: "Summarize", body: "Summarize this week's #support threads", model: "Atlas Mini 5" },
  { icon: Filter, title: "Triage", body: "Sort the new tickets by urgency", model: "Atlas Mini 5" },
  { icon: PenLine, title: "Draft a reply", body: "Draft a reply to the refund request", model: "Atlas 5" },
];

export default function CarouselOneExample() {
  return (
    <div className="mx-auto w-full max-w-[336px] py-[22px]">
      <Carousel label="Prompt suggestions">
        {SLIDES.map((s) => (
          <div key={s.title} className="flex h-full flex-col items-start gap-1 rounded-2xl border bg-card p-4 text-left">
            <span className="mb-3 grid size-8 place-items-center rounded-lg bg-muted text-foreground">
              <s.icon className="size-3.5" />
            </span>
            <div className="text-[14px] font-semibold leading-snug">{s.title}</div>
            <p className="text-[13px] leading-snug text-muted-foreground">{s.body}</p>
            <span className="mt-2 rounded-md bg-muted px-1.5 py-0.5 text-[11.5px] font-medium text-muted-foreground">{s.model}</span>
          </div>
        ))}
      </Carousel>
    </div>
  );
}
