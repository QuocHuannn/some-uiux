"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { encodeQr, QRCode, utf8Length, type QRCodeLevel } from "@/components/ui/some-uiux/qr-code/qr-code";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Long text, limits and download";

const START =
  "BEGIN:VCARD\nVERSION:3.0\nN:Tran;Linh;;;\nFN:Linh Tran\nORG:Harbour Lane Studio\nTITLE:Design engineer\nTEL;TYPE=work:+1 555 0142 3377\nEMAIL:linh.tran@example.com\nURL:https://example.com/linh\nNOTE:Met at the spring design meetup.\nEND:VCARD";

export default function LongTextExample() {
  const [value, setValue] = useState(START);
  const [level, setLevel] = useState<QRCodeLevel>("M");
  const bytes = utf8Length(value);
  const deferred = useDeferredValue(value);
  const code = useMemo(() => encodeQr(deferred, level), [deferred, level]);
  return (
    <div className="mx-auto flex w-full max-w-[620px] flex-col items-center gap-5 py-4 sm:flex-row sm:items-start">
      <div className="flex w-full min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3 text-[12.5px] text-muted-foreground">
          <label htmlFor="qr-long-text">Text to encode</label>
          <span className="text-[12px] tabular-nums">
            {bytes.toLocaleString("en-US")} bytes{code.status === "ok" && ` · ${code.size}×${code.size} modules`}
          </span>
        </div>
        <Textarea id="qr-long-text" value={value} onChange={(e) => setValue(e.target.value)} autosize minRows={6} maxRows={12} className="font-mono text-[12.5px]" />
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="xs" variant="secondary" onClick={() => setValue((v) => (v || START).repeat(Math.ceil(3000 / utf8Length(v || START))).slice(0, 3000))}>
            Fill past the limit
          </Button>
          <Button size="xs" variant="secondary" onClick={() => setValue(START)}>
            Reset
          </Button>
          <Button size="xs" variant="secondary" onClick={() => setValue("")}>
            Clear
          </Button>
        </div>
      </div>
      <QRCode value={value} level={level} size={240} actions filename="qr-code-text" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Level">
            <SegmentedControl aria-label="Level" size="sm" value={level} onValueChange={(v) => setLevel(v as QRCodeLevel)} options={[{ value: "L", label: "L" }, { value: "M", label: "M" }, { value: "Q", label: "Q" }, { value: "H", label: "H" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
