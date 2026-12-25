"use client";

import { ApiPlayground, type ApiEndpoint, type ApiRequest, type ApiResponse } from "@/components/ui/some-uiux/api-playground/api-playground";

export const title = "API Playground";
export const flush = true;

const CREATE_BOOKING: ApiEndpoint = {
  method: "POST",
  baseUrl: "https://api.lanternboats.example/v1",
  path: "/harbours/{harbour_id}/bookings",
  title: "Book a boat",
  description: "Holds a boat for ten minutes. Pay within that time to keep it.",
  auth: { kind: "bearer", label: "API key", description: "Any text works in this demo. Try “wrong”.", variable: "LANTERN_KEY" },
  pathParams: [{ name: "harbour_id", type: "string", default: "hoi-an", description: "From the list of harbours." }],
  query: [{ name: "expand", type: "enum", options: ["boat", "guests", "price"], description: "Send the full object instead of its id." }],
  headers: [{ name: "Idempotency-Key", type: "string", placeholder: "One per booking", description: "Sending the same key twice books once." }],
  body: [
    { name: "boat", type: "enum", options: ["rowing", "basket", "sampan"], required: true, default: "basket" },
    { name: "date", type: "string", required: true, default: "2027-02-14", description: "Year, month, day." },
    { name: "hours", type: "number", required: true, min: 0.5, max: 8, default: 1.5 },
    { name: "life_jackets", type: "boolean", default: true },
    {
      name: "contact",
      type: "object",
      required: true,
      fields: [
        { name: "name", type: "string", required: true, default: "Mai Đặng" },
        { name: "phone", type: "string", placeholder: "+84 235 555 0142" },
      ],
    },
    { name: "tags", type: "array", items: { name: "tag", type: "string" }, default: ["birthday"], max: 5 },
  ],
};

/** Stands in for the server: it checks what a real one would check. */
function answer(request: ApiRequest): ApiResponse {
  const headers = { "content-type": "application/json", "x-request-id": "req_8f21c0", "ratelimit-remaining": "58" };
  if (request.headers.Authorization === "Bearer wrong") return { status: 401, headers, body: { error: { code: "bad_key", message: "This key does not exist or was revoked." } } };
  const body = JSON.parse(request.body ?? "{}") as Record<string, unknown>;
  if (body.boat === "sampan") return { status: 409, headers, body: { error: { code: "boat_taken", message: "Both sampans are out on that day.", free_from: "2027-02-15" } } };
  const hours = Number(body.hours);
  return {
    status: 201,
    headers: { ...headers, location: "/v1/bookings/bkg_31Q7" },
    body: { id: "bkg_31Q7", status: "held", held_until: "2027-02-14T09:10:00+07:00", harbour: decodeURIComponent(new URL(request.url).pathname.split("/")[3] ?? ""), ...body, price: { amount: Math.round(hours * 240_000), currency: "VND" } },
  };
}

const send = (request: ApiRequest, signal: AbortSignal) =>
  new Promise<ApiResponse>((resolve, reject) => {
    const t = setTimeout(() => resolve(answer(request)), 900);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)));
  });

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-5xl p-3 sm:p-6">
      <ApiPlayground endpoint={CREATE_BOOKING} onSend={send} defaultToken="lk_demo_7Yp2mQx4" />
    </div>
  );
}
