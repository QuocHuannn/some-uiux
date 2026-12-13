"use client";

import { SchemaDisplay, type SchemaField } from "@/components/ui/some-uiux/schema-display/schema-display";

export const title = "Schema Display";

const LINE: SchemaField = {
  name: "line",
  type: "object",
  properties: [
    { name: "description", type: "string", required: true, example: "Pro plan, 12 days" },
    { name: "amount", type: "integer", required: true, description: "In the smallest currency unit (cents)." },
    { name: "proration", type: "boolean", default: false },
  ],
};

const INVOICE: SchemaField[] = [
  { name: "id", type: "string", format: "uuid", required: true },
  { name: "status", type: "string", required: true, enum: ["draft", "open", "paid", "void"] },
  { name: "customer", type: "object", required: true, properties: [{ name: "id", type: "string", required: true }, { name: "email", type: "string", format: "email", nullable: true }] },
  { name: "lines", type: "array", required: true, items: LINE, description: "Each charge on the invoice, in order." },
  { name: "total", type: "integer", required: true, description: "Rounded once, half-to-even, from the exact line amounts." },
  { name: "due_at", type: "string", format: "date-time" },
  { name: "memo", type: "string", deprecated: true, description: "Use notes instead." },
];

export default function SchemaDisplayExample() {
  return (
    <div className="mx-auto w-full max-w-[680px] py-4">
      <SchemaDisplay
        method="PATCH"
        path="/v1/invoices/{invoice_id}"
        baseUrl="https://api.example.com"
        summary="Update a draft invoice"
        description="Only draft invoices change. Lines you send replace the existing ones; totals are worked out again."
        parameters={[
          { name: "invoice_id", in: "path", type: "string", format: "uuid", required: true },
          { name: "expand", in: "query", type: "string", enum: ["customer", "lines"], description: "Inline related objects in the response." },
          { name: "Idempotency-Key", in: "header", type: "string", description: "Retries with the same key apply once." },
        ]}
        body={{
          contentType: "application/json",
          required: true,
          fields: [
            { name: "lines", type: "array", items: LINE },
            { name: "due_at", type: "string", format: "date-time" },
            { name: "notes", type: "string", example: "Thanks for upgrading" },
          ],
        }}
        responses={[
          { status: 200, description: "The updated invoice.", contentType: "application/json", fields: INVOICE },
          { status: 409, description: "The invoice is no longer a draft.", fields: [{ name: "error", type: "object", properties: [{ name: "code", type: "string", enum: ["invoice_not_draft"] }, { name: "message", type: "string" }] }] },
          { status: 422, description: "A line is missing its amount.", fields: [{ name: "error", type: "object", properties: [{ name: "code", type: "string" }, { name: "field", type: "string", example: "lines[2].amount" }] }] },
          { status: 500, description: "Something failed on our side; retry with the same Idempotency-Key." },
        ]}
      />
    </div>
  );
}
