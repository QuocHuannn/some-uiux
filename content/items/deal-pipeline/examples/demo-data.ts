import type { Deal, PipelineStage } from "@/components/ui/some-uiux/blocks/crm/deal-pipeline";
import { demoAvatar } from "@/content/demo-avatars";

export const TODAY = "2026-11-19";

export const STAGES: PipelineStage[] = [
  { id: "lead", title: "Lead", probability: 0.1, tone: "neutral" },
  { id: "qualified", title: "Qualified", probability: 0.25, tone: "info" },
  { id: "proposal", title: "Proposal", probability: 0.5, tone: "accent" },
  { id: "negotiation", title: "Negotiation", probability: 0.75, tone: "warning" },
  { id: "won", title: "Won", probability: 1, tone: "success" },
];

const owner = (name: string) => ({ owner: name, ownerSrc: demoAvatar(name) });

export const DEALS: Deal[] = [
  { id: "d1", stage: "lead", title: "Harbor Lane pilot", company: "Harbor Lane Studio", amount: 6000, close: "2027-01-15", lastTouch: "5d ago", ...owner("Theo Lindqvist") },
  { id: "d2", stage: "lead", title: "Quill Mill seats", company: "Quill Mill", amount: 3200, close: "2027-01-30", lastTouch: "8d ago", ...owner("Sana Whitfield") },
  { id: "d3", stage: "qualified", title: "Marlow Freight renewal", company: "Marlow Freight", amount: 18400, close: "2026-11-28", lastTouch: "2d ago", ...owner("Sana Whitfield") },
  { id: "d4", stage: "qualified", title: "Larkspur expansion", company: "Larkspur Labs", amount: 24000, close: "2026-12-18", lastTouch: "1d ago", ...owner("Theo Lindqvist") },
  { id: "d5", stage: "proposal", title: "Fennel Works platform", company: "Fennel Works", amount: 52000, close: "2026-11-12", lastTouch: "3d ago", ...owner("Maya Okafor") },
  { id: "d6", stage: "proposal", title: "Copper Field add-on", company: "Copper Field", amount: 9800, close: "2026-12-05", lastTouch: "4d ago", ...owner("Theo Lindqvist") },
  { id: "d7", stage: "negotiation", title: "Ashgrove Bank rollout", company: "Ashgrove Bank", amount: 76000, close: "2026-12-01", lastTouch: "today", ...owner("Maya Okafor") },
  { id: "d8", stage: "won", title: "Tidewater renewal", company: "Tidewater Co", amount: 12600, close: "2026-11-03", lastTouch: "2w ago", ...owner("Sana Whitfield") },
];
