"use client";

import { useRef, useState } from "react";
import { ApiPlayground, type ApiEndpoint, type ApiRequest, type ApiResponse } from "@/components/ui/some-uiux/api-playground/api-playground";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Filter a list";
export const flush = true;

const LIST_PARCELS: ApiEndpoint = {
  method: "GET",
  baseUrl: "https://api.tallyroute.example/v2",
  path: "/parcels",
  title: "List parcels",
  auth: { kind: "header", header: "X-Tally-Key", label: "Test key", optional: true, description: "Without one you get public parcels only.", variable: "TALLY_KEY" },
  query: [
    { name: "status", type: "array", items: { name: "status", type: "enum", options: ["packed", "on_the_way", "delivered", "returned"] }, default: ["on_the_way"], description: "Any of these." },
    { name: "to_city", type: "string", placeholder: "Porto" },
    { name: "weight", type: "object", description: "In grams.", fields: [{ name: "min", type: "integer", min: 0 }, { name: "max", type: "integer", min: 0 }] },
    { name: "fragile", type: "boolean" },
    { name: "limit", type: "integer", min: 1, max: 100, default: 3 },
  ],
};

const PARCELS = [
  { id: "pcl_7Q2MZD", status: "on_the_way", to: "Porto", grams: 1840, fragile: true },
  { id: "pcl_1K9XTA", status: "on_the_way", to: "Braga", grams: 420, fragile: false },
  { id: "pcl_5H3RWN", status: "delivered", to: "Porto", grams: 7300, fragile: false },
  { id: "pcl_9C8VLE", status: "packed", to: "Faro", grams: 260, fragile: true },
  { id: "pcl_2J6PYS", status: "returned", to: "Coimbra", grams: 980, fragile: false },
  { id: "pcl_4D7BGU", status: "on_the_way", to: "Évora", grams: 3150, fragile: false },
];

function list(url: string): ApiResponse {
  const q = new URL(url).searchParams;
  const status = q.getAll("status");
  const found = PARCELS.filter((p) => (!status.length || status.includes(p.status)) && (!q.get("to_city") || p.to.toLowerCase() === q.get("to_city")!.toLowerCase()) && p.grams >= Number(q.get("weight[min]") ?? 0) && p.grams <= Number(q.get("weight[max]") ?? Infinity) && (!q.get("fragile") || String(p.fragile) === q.get("fragile")));
  const data = found.slice(0, Number(q.get("limit") ?? 20));
  return { status: 200, headers: { "content-type": "application/json", "cache-control": "private, max-age=10" }, body: { data, total: found.length, has_more: data.length < found.length } };
}

export default function Example() {
  const [server, setServer] = useState("fine");
  const mode = useRef(server);
  const pick = (v: string) => {
    mode.current = v;
    setServer(v);
  };
  const send = (request: ApiRequest, signal: AbortSignal) =>
    new Promise<ApiResponse>((resolve, reject) => {
      const how = mode.current;
      const t = setTimeout(
        () => {
          if (how === "busy") resolve({ status: 429, headers: { "content-type": "application/json", "retry-after": "20" }, body: { error: { code: "slow_down", message: "Too many requests. Try again in 20 seconds." } } });
          else if (how === "offline") reject(new Error("The browser could not reach api.tallyroute.example. Check your connection, or whether the API allows calls from this page."));
          else resolve(list(request.url));
        },
        how === "slow" ? 12_000 : 500,
      );
      signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)));
    });
  return (
    <div className="mx-auto w-full max-w-5xl p-3 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 px-1">
        <p className="text-[13px] text-muted-foreground">How the server behaves in this demo</p>
        <SegmentedControl
          size="sm"
          aria-label="How the server behaves in this demo"
          value={server}
          onValueChange={pick}
          options={[
            { value: "fine", label: "Fine" },
            { value: "busy", label: "Busy" },
            { value: "offline", label: "Offline" },
            { value: "slow", label: "Slow" },
          ]}
        />
      </div>
      <ApiPlayground endpoint={LIST_PARCELS} onSend={send} />
    </div>
  );
}
