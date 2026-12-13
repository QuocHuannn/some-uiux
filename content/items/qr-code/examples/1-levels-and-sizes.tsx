"use client";

import { useState } from "react";
import { encodeQr, LEVEL_RECOVERY, QRCode, type QRCodeLevel } from "@/components/ui/some-uiux/qr-code/qr-code";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Levels and sizes";

const VALUE = "https://someuiux.ventrarocket.vn/docs/qr-code?ref=levels";
const LEVELS: QRCodeLevel[] = ["L", "M", "Q", "H"];

export default function LevelsExample() {
  const [size, setSize] = useState("128");
  const [margin, setMargin] = useState("4");
  return (
    <div className="flex flex-wrap items-start justify-center gap-x-6 gap-y-5 py-6">
      {LEVELS.map((level) => {
        const code = encodeQr(VALUE, level);
        const grid = code.status === "ok" ? `${code.size}×${code.size}` : "";
        return (
          <QRCode
            key={level}
            value={VALUE}
            level={level}
            size={Number(size)}
            margin={Number(margin)}
            label={`QR code at level ${level}: ${VALUE}`}
            caption={
              <>
                <span className="font-medium text-foreground">Level {level}</span>
                <br />
                {LEVEL_RECOVERY[level]} can be lost · {grid}
              </>
            }
          />
        );
      })}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={setSize} options={[{ value: "96", label: "96" }, { value: "128", label: "128" }, { value: "160", label: "160" }]} />
          </PanelRow>
          <PanelRow label="Quiet zone">
            <SegmentedControl aria-label="Quiet zone" size="sm" value={margin} onValueChange={setMargin} options={[{ value: "4", label: "4 modules" }, { value: "2", label: "2" }, { value: "0", label: "None" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
