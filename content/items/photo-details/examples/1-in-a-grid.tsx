"use client";

import { useState } from "react";
import { PhotoDetails } from "@/components/ui/some-uiux/photo-details/photo-details";

export const title = "In a grid, one open at a time";

const SCANS = [
  {
    id: "drawer",
    src: "/demo/catalogue/drawer.webp",
    alt: "An open drawer of index cards",
    width: 1400,
    height: 933,
    fileName: "MS-0412_drawer-07_recto.tif",
    note: "The lace room’s own index, one card per pattern.",
    details: [
      { label: "Shelf mark", value: "MS 0412, drawer 7" },
      { label: "Scanned", value: "11 November 2026" },
      { label: "Resolution", value: "600 ppi, 16 bit" },
      { label: "Checksum", value: "9f4c1e7ab2d03856", mono: true },
      { label: "Condition", value: "Two cards foxed at the lower edge, brass label holder replaced around 1950" },
      { label: "Held by", value: "Reading room 2, by appointment" },
    ],
  },
  {
    id: "phone",
    src: "/demo/frontdesk/bench-phone.webp",
    alt: "A cream rotary telephone on a workbench",
    width: 1600,
    height: 1067,
    fileName: "OB-1187_telephone_front.tif",
    note: "From the porter’s desk, still wired when it came in.",
    details: [
      { label: "Object", value: "OB 1187, rotary telephone" },
      { label: "Scanned", value: "18 November 2026" },
      { label: "Checksum", value: "41b0d9e6c87f225a", mono: true },
    ],
  },
];

export default function InAGridExample() {
  const [open, setOpen] = useState<string | null>("drawer");
  return (
    <div className="mx-auto grid w-full max-w-[760px] items-start gap-4 py-4 sm:grid-cols-2">
      {SCANS.map(({ id, ...scan }) => (
        <PhotoDetails key={id} {...scan} open={open === id} onOpenChange={(next) => setOpen(next ? id : null)} photoClassName="aspect-square" />
      ))}
    </div>
  );
}
