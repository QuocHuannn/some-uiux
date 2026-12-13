import { Filter, Languages, PenLine, AlignLeft, Search } from "lucide-react";
import { Carousel } from "@/components/ui/some-uiux/carousel/carousel";

export const title = "Carousel";

const SLIDES = [
  { icon: AlignLeft, title: "Summarize", body: "Summarize this week's #support threads", model: "Atlas Mini 5" },
  { icon: Filter, title: "Triage", body: "Sort the new tickets by urgency", model: "Atlas Mini 5" },
  { icon: PenLine, title: "Draft a reply", body: "Draft a reply to the refund request", model: "Atlas 5" },
  { icon: Languages, title: "Translate", body: "Translate the release notes into French", model: "Atlas Mini 5" },
  { icon: Search, title: "Research", body: "Find what customers say about pricing", model: "Atlas 5" },
];

function Slide({ icon: Icon, title, body, model }: (typeof SLIDES)[number]) {
  return (
    <div className="flex h-full flex-col items-start gap-1 rounded-2xl border bg-card p-4 text-left">
      <span className="mb-3 grid size-8 place-items-center rounded-lg bg-muted text-foreground">
        <Icon className="size-3.5" />
      </span>
      <div className="text-[14px] font-semibold leading-snug">{title}</div>
      <p className="text-[13px] leading-snug text-muted-foreground">{body}</p>
      <span className="mt-2 rounded-md bg-muted px-1.5 py-0.5 text-[11.5px] font-medium text-muted-foreground">{model}</span>
    </div>
  );
}

export default function CarouselExample() {
  return (
    <div className="w-full px-6 py-[22px]">
      <Carousel label="Prompt suggestions" perView={1.2} perViewWide={3}>
        {SLIDES.map((s) => (
          <Slide key={s.title} {...s} />
        ))}
      </Carousel>
    </div>
  );
}
