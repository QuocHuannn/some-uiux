"use client";

import { CardIndex, type IndexCard } from "@/components/ui/some-uiux/card-index/card-index";

export const title = "Before your first lesson";

const ASKED: { id: string; tab: string; ask: string; answer: string }[] = [
  { id: "never", tab: "Never swum", ask: "I am 52 and I have never swum. Is that a problem?", answer: "Eleven of the fourteen people in the Monday group were past forty when they started. The pool is 1.1 metres deep at our end, so you can stand up at any moment, and nobody goes under before they want to." },
  { id: "bring", tab: "Bring", ask: "What do I need to bring?", answer: "Something to swim in, a towel, and a pound coin for the locker, which you get back. We lend goggles and caps. Shorts are fine as long as they stop above the knee." },
  { id: "pay", tab: "Paying", ask: "Do I pay for the whole term?", answer: "The first lesson is £9 and you decide after it. The rest of the term is £84 for ten Mondays. If you start late you only pay for the weeks that are left." },
  { id: "miss", tab: "Missed one", ask: "I cannot come next week. Do I lose it?", answer: "Tell us by noon on the day and you can take the place on Thursday at 19:00 or Saturday at 8:00 instead, any time in the same term." },
  { id: "glasses", tab: "Glasses", ask: "I see nothing without my glasses.", answer: "Keep them on until the edge. We have goggles from minus 1.5 to minus 6 in the box by the door, and Ines shouts, so you will know where she is." },
];
const cards: IndexCard[] = ASKED.map((q) => ({
  id: q.id,
  tab: q.tab,
  content: (
    <div className="grid content-start gap-2">
      <h3 className="text-[18px] leading-snug font-semibold text-balance">{q.ask}</h3>
      <p className="max-w-[60ch] text-[14.5px] leading-relaxed text-pretty text-muted-foreground">{q.answer}</p>
    </div>
  ),
}));

/** The front desk's box of answers, five cards in one round of tabs. */
export default function BeforeYourFirstLessonExample() {
  return (
    <div className="mx-auto grid w-full max-w-[720px] gap-4 px-1 py-2">
      <div>
        <h3 className="text-[17px] font-semibold">Adult beginners, Mondays at 19:30</h3>
        <p className="text-[13.5px] text-muted-foreground">What people ask at the desk before their first lesson.</p>
      </div>
      <CardIndex label="Questions about the first lesson" cards={cards} cuts={5} />
    </div>
  );
}
