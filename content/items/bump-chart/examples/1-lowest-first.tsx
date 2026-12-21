"use client";

import { BumpChart } from "@/components/ui/some-uiux/bump-chart/bump-chart";

export const title = "Lowest first";

const ROUNDS = ["Heat 1", "Heat 2", "Heat 3", "Semi", "Final"];
const CREWS = [
  { key: "north", label: "North Quay", values: [412.8, 409.1, 405.6, 401.2, 398.4] },
  { key: "ferry", label: "Ferry Lane", values: [409.5, 411.3, 407.9, 404.8, 399.9] },
  { key: "mill", label: "Mill Pond", values: [415.2, 406.7, 403.1, 402.5, 401.7] },
  { key: "abbey", label: "Abbey", values: [407.3, 410.2, 409.4, 406.9, 404.3] },
  { key: "weir", label: "Weir Side", values: [418.0, 414.6, 410.8, null, null] },
];
const time = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;

export default function LowestFirstExample() {
  return <BumpChart periods={ROUNDS} series={CREWS} label="Rowing crews by time, fastest first" rankBy="asc" format={time} />;
}
