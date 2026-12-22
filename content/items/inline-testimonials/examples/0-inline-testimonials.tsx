"use client";

import { InlineTestimonials } from "@/components/ui/some-uiux/inline-testimonials/inline-testimonials";

export const title = "Inline Testimonials";

const PEOPLE = [
  { id: "ada", name: "Ada Park", role: "Head baker, Crumb & Alder", photo: "/demo/team/ada-park.jpg", quote: "I used to do the flour order on the back of a tray liner at eleven at night. Now it is a list I check with my coffee, and the driver comes when it says." },
  { id: "bruno", name: "Bruno Costa", short: "Bruno", role: "Owner, two cafés in Setúbal", photo: "/demo/team/bruno-costa.jpg", quote: "We threw away less bread in March than in any week of February. That paid for the year." },
  { id: "freya", name: "Freya Holm", role: "Runs a stall at three markets", photo: "/demo/team/freya-holm.jpg", quote: "It knows that rain on Friday means half the focaccia on Saturday. I did not have to teach it that." },
];

export default function InlineTestimonialsExample() {
  return (
    <div className="mx-auto w-full max-w-[600px] py-8">
      <InlineTestimonials
        className="text-[20px] leading-[1.7] tracking-[-0.005em] text-pretty"
        testimonials={PEOPLE}
        text="Batchbook plans tomorrow’s bake from what you sold today. {{ada}} stopped doing orders at midnight, {{bruno}} bins a third less bread, and {{freya}}, who sells outdoors, lets it read the forecast before she touches the dough. It takes one evening to set up, and your recipes stay yours."
      />
    </div>
  );
}
