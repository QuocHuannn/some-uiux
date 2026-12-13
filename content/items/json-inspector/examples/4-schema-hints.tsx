"use client";

import { useState } from "react";
import { JsonSchemaInspector } from "@/components/ui/some-uiux/json-inspector/json-inspector-diff";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import { ORDER, ORDER_SCHEMA } from "../data";

export const title = "Schema hints";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function SchemaExample() {
  const [types, setTypes] = useState(false);
  return (
    <>
      <div className="px-0.5 py-4"><JsonSchemaInspector value={ORDER} schema={ORDER_SCHEMA} label="order.shipped" showTypes={types} defaultExpandDepth={3} /></div>
      <ExamplePanel>
        <div>
          <Button variant="secondary" size="sm" icon={types ? <Check /> : undefined} className={types ? PRESSED : UNPRESSED} onClick={() => setTypes((t) => !t)}>
            Types on every row
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
