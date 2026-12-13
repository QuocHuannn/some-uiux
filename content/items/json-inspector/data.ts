import type { JsonSchema } from "@/components/ui/some-uiux/json-inspector/schema-utils";

/** The order.shipped webhook the JSON inspector examples read. */
export const ORDER = {
  id: "ord_10482",
  status: "shipped",
  total: { amount: 14000, currency: "EUR" },
  items: [
    { id: "li_1", sku: "LAMP-OAK-S", qty: 1 },
    { id: "li_2", sku: "BULB-E27-W", qty: 3 },
    { id: "li_3", sku: "CORD-2M-BK", qty: 1 },
  ],
  shipped_at: "2026-11-19T08:41:55Z",
  updated_by: 4812,
};

export const EVENT = {
  id: "evt_7Q2M4K",
  type: "order.shipped",
  created: "2026-11-19T08:42:17Z",
  livemode: false,
  data: { order: ORDER },
  request: { id: "req_9f1c", idempotency_key: "b6c1e0a4-2f7d-4c3e-9a51-0d8e7f2b3c41" },
  "x-delivery-attempt": 1,
};

/** v12 of the order, before it shipped. */
export const ORDER_V12 = {
  id: "ord_10482",
  status: "paid",
  total: { amount: 12850, currency: "EUR" },
  items: [
    { id: "li_1", sku: "LAMP-OAK-S", qty: 1 },
    { id: "li_2", sku: "BULB-E27-W", qty: 2 },
  ],
  coupon: "WELCOME10",
  updated_by: "ops@shop.example",
};

export const ORDER_SCHEMA: JsonSchema = {
  type: "object",
  required: ["id", "status", "total", "items"],
  properties: {
    id: { type: "string" },
    status: { type: "string", enum: ["paid", "shipped", "delivered"] },
    total: { type: "object", required: ["amount", "currency"], properties: { amount: { type: "integer" }, currency: { type: "string" } } },
    items: { type: "array", items: { type: "object", required: ["id", "sku", "qty"], properties: { id: { type: "string" }, sku: { type: "string" }, qty: { type: "integer" } } } },
    shipped_at: { type: "string", format: "date-time" },
    updated_by: { type: "string" },
  },
};
