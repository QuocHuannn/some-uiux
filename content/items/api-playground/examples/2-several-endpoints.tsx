"use client";

import { useEffect, useState } from "react";
import { API_LANGUAGES, ApiPlayground, type ApiEndpoint, type ApiLanguage, type ApiRequest, type ApiResponse } from "@/components/ui/some-uiux/api-playground/api-playground";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Several endpoints";
export const flush = true;

const BASE = "https://greenhouse.local/api";
const ENDPOINTS: Record<string, ApiEndpoint> = {
  watering: {
    method: "PUT",
    baseUrl: BASE,
    path: "/beds/{bed}/watering",
    title: "Set a watering plan",
    pathParams: [{ name: "bed", type: "integer", min: 1, default: 4 }],
    body: [
      { name: "paused", type: "boolean", required: true, default: false },
      {
        name: "rounds",
        type: "array",
        required: true,
        max: 6,
        items: {
          name: "round",
          type: "object",
          fields: [
            { name: "at", type: "string", required: true, placeholder: "06:30" },
            { name: "litres", type: "number", required: true, min: 0.1, max: 40 },
            { name: "days", type: "array", items: { name: "day", type: "enum", options: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] } },
          ],
        },
        default: [{ at: "06:30", litres: 4.5, days: ["mon", "thu"] }],
      },
      { name: "note", type: "string", multiline: true, placeholder: "For whoever checks the beds" },
    ],
  },
  report: { method: "GET", baseUrl: BASE, path: "/report.txt", title: "Today’s report", description: "Plain text, for printing." },
  forget: { method: "DELETE", baseUrl: BASE, path: "/sensors/{sensor_id}", title: "Forget a sensor", description: "It can be added again later.", pathParams: [{ name: "sensor_id", type: "string", placeholder: "soil-07" }] },
};

/** A language of your own: any function from the request to text. */
const httpie: ApiLanguage = {
  id: "raw",
  label: "HTTP",
  write: (r) => [`${r.method} ${r.url.replace(/^https?:\/\/[^/]+/, "")} HTTP/1.1`, `Host: ${new URL(r.url).host}`, ...r.headers.map((h) => `${h.name}: ${h.value}${h.variable ? `<${h.variable}>` : ""}`), ...(r.body === undefined ? [] : ["", JSON.stringify(r.body, null, 2)])].join("\n"),
};
const LANGUAGES = [httpie, ...API_LANGUAGES.filter((l) => l.id !== "go")];

const REPORT = "Greenhouse 2, 26 December\n\nBed 1   tomatoes    21.4 °C   62% wet\nBed 2   basil       22.0 °C   58% wet\nBed 4   lettuce     17.8 °C   71% wet\n\nBed 3 was not measured: its sensor is silent since 04:10.\n";

const send = async (request: ApiRequest): Promise<ApiResponse> => {
  await new Promise((r) => setTimeout(r, 400));
  if (request.method === "DELETE") return { status: 204 };
  if (request.method === "GET") return { status: 200, headers: { "content-type": "text/plain; charset=utf-8" }, body: REPORT };
  return { status: 200, headers: { "content-type": "application/json" }, body: request.body };
};

export default function Example() {
  const [which, setWhich] = useState("watering");
  // Docs often fetch their schema: until it is here the playground keeps its place.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (ready) return;
    const t = setTimeout(() => setReady(true), 900);
    return () => clearTimeout(t);
  }, [ready]);
  return (
    <div className="mx-auto w-full max-w-5xl p-3 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          size="sm"
          aria-label="Endpoint"
          value={which}
          onValueChange={setWhich}
          options={[
            { value: "watering", label: "Watering" },
            { value: "report", label: "Report" },
            { value: "forget", label: "Forget" },
          ]}
        />
        <Button variant="ghost" size="sm" onClick={() => setReady(false)}>
          Load it again
        </Button>
      </div>
      <ApiPlayground endpoint={ready ? ENDPOINTS[which] : undefined} onSend={send} languages={LANGUAGES} />
    </div>
  );
}
