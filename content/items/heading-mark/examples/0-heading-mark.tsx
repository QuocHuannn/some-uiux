"use client";

import { useState } from "react";
import { HeadingMarkGroup } from "@/components/ui/some-uiux/heading-mark";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import { MARKS } from "./marks";

export const title = "Heading Mark";

export default function HeadingMarkExample() {
  const [variant, setVariant] = useState<"row" | "stack" | "hand">("stack");
  const [count, setCount] = useState(4);
  const [join, setJoin] = useState<"or" | "and">("or");
  const [size, setSize] = useState(72);
  const btn = (active: boolean) => (active ? PRESSED : UNPRESSED);
  return (
    <>
      <h2 className="mx-auto max-w-[680px] px-4 py-8 text-center font-semibold tracking-tight text-balance" style={{ fontSize: size, lineHeight: 1.1 }}>
        Your agent&apos;s UI kit. Works with <HeadingMarkGroup marks={MARKS.slice(0, count)} variant={variant} join={join} />
      </h2>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Variant">
            <div className="flex gap-1">
              {(["row", "stack", "hand"] as const).map((v) => (
                <button key={v} type="button" className={btn(variant === v)} onClick={() => setVariant(v)}>{v}</button>
              ))}
            </div>
          </PanelRow>
          <PanelRow label="Marks">
            <div className="flex gap-1">
              {[2, 3, 4, 5].map((n) => (
                <button key={n} type="button" className={btn(count === n)} onClick={() => setCount(n)}>{n}</button>
              ))}
            </div>
          </PanelRow>
          <PanelRow label="Join">
            <div className="flex gap-1">
              {(["or", "and"] as const).map((j) => (
                <button key={j} type="button" className={btn(join === j)} onClick={() => setJoin(j)}>{j}</button>
              ))}
            </div>
          </PanelRow>
          <PanelRow label="Size">
            <div className="flex gap-1">
              {[48, 72, 96].map((s) => (
                <button key={s} type="button" className={btn(size === s)} onClick={() => setSize(s)}>{s}</button>
              ))}
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
