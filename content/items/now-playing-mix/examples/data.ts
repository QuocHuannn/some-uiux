import type { QueueItem } from "@/components/ui/some-uiux/blocks/now-playing-mix/now-playing-mix";

export const CURRENT: QueueItem = { id: "slow-harbor", title: "Slow Harbor", artist: "The Lanterns", duration: 225, hue: 40, src: "/demo/content/slow-harbor.mp3" };
export const QUEUE: QueueItem[] = [
  CURRENT,
  { id: "paper-boats", title: "Paper Boats", artist: "Mina Vale", hue: 275, duration: 192, src: "/demo/content/paper-boats.mp3" },
  { id: "low-tide-radio", title: "Low Tide Radio", artist: "North Quay", hue: 182, duration: 248, src: "/demo/content/paper-boats.mp3" },
];
