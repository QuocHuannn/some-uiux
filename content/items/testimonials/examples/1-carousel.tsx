"use client";

import type { Testimonial } from "@/components/ui/some-uiux/blocks/marketing/testimonials";
import { TestimonialsCarousel } from "@/components/ui/some-uiux/blocks/marketing/testimonials-carousel";

export const title = "Carousel";
export const flush = true;

const face = (n: string) => `/demo/marketing/avatars/${n}.svg`;

const ITEMS: Testimonial[] = [
  { quote: "Reviews that took a morning now take ten minutes. Every agent run lands on one board with its cost and its diff.", name: "Mara Lindqvist", role: "Head of Platform", company: "Fernhill Systems", avatar: face("mara-lindqvist"), context: "Rolled out to 42 engineers in March", metrics: [{ value: "10 min", label: "to review a run, was 3 h" }, { value: "-38%", label: "cost per run since March" }, { value: "100%", label: "of runs with cost and diff on one board" }] },
  { quote: "The approval step is the part I did not know I needed. Nothing ships until a person says yes.", name: "Tomás Ortega", role: "Staff Engineer", company: "Quillbyte", avatar: face("tomas-ortega") },
  { quote: "Setup took an afternoon. The docs answered each question before I had to ask it.", name: "Priya Raman", role: "CTO", company: "Lumen Works", avatar: face("priya-raman") },
  { quote: "Support triage runs overnight now. We start the day with drafts to review, not a backlog.", name: "Jonah Feld", role: "Support Lead", company: "Harbor Labs", avatar: face("jonah-feld") },
  { quote: "Cost per run sits on every card, which made the budget conversation very short.", name: "Aiko Tanaka", role: "Finance Ops", company: "Saltmarsh Co", avatar: face("aiko-tanaka") },
  { quote: "It feels like a calm control room rather than another chat window.", name: "Linh Tran", role: "Product Designer", company: "Ridgeway Studio", avatar: face("linh-tran") },
];

export default function TestimonialsCarouselExample() {
  return <TestimonialsCarousel eyebrow="Customers" title="Teams that run on Northwind" items={ITEMS} spacing="tight" />;
}
