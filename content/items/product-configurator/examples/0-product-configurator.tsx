"use client";

import type { ReactNode } from "react";
import { ProductConfigurator, type ConfigChoice, type ConfigGroup, type ConfigLayer, type ConfigRule } from "@/components/ui/some-uiux/product-configurator/product-configurator";

export const title = "Product Configurator";
export const flush = true;

const GROUPS: ConfigGroup[] = [
  {
    id: "top",
    label: "Top",
    options: [
      { id: "ash", label: "Ash", swatch: "#d9bf94" },
      { id: "oak", label: "Smoked oak", swatch: "#8a6545", add: 9000, days: 15 },
      { id: "green", label: "Green linoleum", swatch: "#5f7466", add: 4000 },
      { id: "ink", label: "Ink linoleum", swatch: "#39424e", add: 4000 },
      { id: "rose", label: "Clay linoleum", swatch: "#b87a66", add: 4000, soldOut: "The next sheets come in March." },
    ],
  },
  {
    id: "size",
    label: "Width",
    hint: "All of them are 70 cm deep.",
    options: [
      { id: "s", label: "120 cm" },
      { id: "m", label: "140 cm", add: 5000 },
      { id: "l", label: "160 cm", add: 9000 },
      { id: "xl", label: "180 cm", add: 16000, days: 8 },
    ],
  },
  {
    id: "legs",
    label: "Legs",
    options: [
      { id: "black", label: "Black steel", swatch: "#2b2b2d" },
      { id: "white", label: "White steel", swatch: "#e9e7e2" },
      { id: "wood", label: "Ash, round", swatch: "#cfae7c", add: 7000 },
    ],
  },
  {
    id: "extras",
    label: "Extras",
    kind: "many",
    options: [
      { id: "drawer", label: "Drawer", description: "Runs on wood, no metal rails", add: 8500 },
      { id: "shelf", label: "Shelf for a screen", description: "Same material as the top, 12 cm high", add: 6000 },
      { id: "tray", label: "Cable tray", description: "Under the back edge", add: 2500 },
    ],
  },
  { id: "plate", label: "Engraving", kind: "text", maxLength: 18, allow: /[\p{L}\p{N} .,&’'-]/u, placeholder: "A name, a date", hint: "On a small brass plate at the front edge.", add: 2000, days: 6 },
];
const RULES: ConfigRule[] = [
  { not: { legs: "wood", size: "xl" }, because: "Wooden legs carry a top of up to 160 cm." },
  { not: { size: "s", extras: "drawer" }, because: "The drawer needs 130 cm between the legs." },
  { not: { top: ["green", "ink"], size: "xl" }, because: "Linoleum comes in sheets of 170 cm." },
  { not: { plate: "*", size: "s" }, because: "The plate sits where the short top is screwed to the legs." },
];

const TOPS: Record<string, [face: string, edge: string]> = { ash: ["#dcc49b", "#c9ab7a"], oak: ["#8f6a4a", "#73523a"], green: ["#66796c", "#c9ab7a"], ink: ["#414b58", "#c9ab7a"], rose: ["#b87a66", "#c9ab7a"] };
const LEGS: Record<string, [light: string, dark: string]> = { black: ["#3a3a3d", "#222224"], white: ["#f1efea", "#d3d0c8"], wood: ["#d3b485", "#b5925f"] };
const HALF: Record<string, number> = { s: 190, m: 222, l: 254, xl: 286 };
const GLIDE = "transition-transform duration-(--su-dur-travel) ease-(--su-ease-out) motion-reduce:transition-none";

const Sheet = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 800 600" fill="none">
    {children}
  </svg>
);
const half = (c: ConfigChoice) => HALF[String(c.size)] ?? 222;
const top = (c: ConfigChoice) => TOPS[String(c.top)] ?? TOPS.ash!;

/** The desk from the front and a little above: legs, a deep face, a thick front edge. */
const LAYERS: ConfigLayer[] = [
  {
    id: "floor",
    render: (c) => (
      <Sheet>
        <ellipse cx="400" cy="512" rx="300" ry="16" fill="#000" opacity="0.1" className={GLIDE} style={{ transformOrigin: "400px 512px", transform: `scaleX(${half(c) / 270})` }} />
      </Sheet>
    ),
  },
  {
    id: "legs",
    render: (c) => {
      const [light, dark] = LEGS[String(c.legs)] ?? LEGS.black!;
      const w = c.legs === "wood" ? 20 : 13;
      return (
        <Sheet>
          {[-1, 1].map((side) => (
            <g key={side} className={GLIDE} style={{ transform: `translateX(${side * (half(c) - 34)}px)` }}>
              <rect x={400 - side * 14 - w / 2} y="296" width={w - 2} height="196" fill={dark} />
              <rect x={400 - w / 2} y="300" width={w} height="212" rx={c.legs === "wood" ? 5 : 1.5} fill={light} />
              <rect x={400 - w / 2} y="300" width={w} height="14" fill="#000" opacity="0.18" />
            </g>
          ))}
        </Sheet>
      );
    },
  },
  {
    id: "tray",
    when: { extras: "tray" },
    render: () => (
      <Sheet>
        <path d="M300 304h200l-8 26H308z" fill="#6d6f74" />
        <path d="M312 312h176M314 320h172" stroke="#000" strokeOpacity="0.25" strokeWidth="2" />
      </Sheet>
    ),
  },
  {
    id: "drawer",
    when: { extras: "drawer" },
    render: (c) => (
      <Sheet>
        <rect x="330" y="300" width="140" height="42" rx="2" fill={c.top === "oak" ? TOPS.oak![1] : TOPS.ash![0]} />
        <rect x="330" y="300" width="140" height="8" fill="#000" opacity="0.18" />
        <path d="M388 323h24" stroke="#000" strokeOpacity="0.45" strokeWidth="5" strokeLinecap="round" />
      </Sheet>
    ),
  },
  {
    id: "top",
    render: (c) => {
      const [face, edge] = top(c);
      const grain = c.top === "ash" || c.top === "oak";
      return (
        <Sheet>
          <g className={GLIDE} style={{ transformOrigin: "400px 0", transform: `scaleX(${half(c) / 254})` }}>
            <path d="M178 236h444l32 50H146z" fill={face} className="transition-[fill] duration-(--su-dur-slow)" />
            {grain && <path d="M172 246c120-6 260 7 456-1M166 256c160 8 300-7 468 2M160 266c130-7 330 8 480-1M154 277c180 6 260-5 492 1" stroke="#000" strokeOpacity="0.1" strokeWidth="1.5" />}
            <path d="M178 236h444l3 5H175z" fill="#fff" opacity="0.18" />
            <rect x="146" y="286" width="508" height="16" fill={edge} className="transition-[fill] duration-(--su-dur-slow)" />
            <rect x="146" y="286" width="508" height="2" fill="#fff" opacity="0.25" />
          </g>
        </Sheet>
      );
    },
  },
  {
    id: "shelf",
    when: { extras: "shelf" },
    render: (c) => {
      const [face, edge] = top(c);
      return (
        <Sheet>
          <path d="M296 214h12v34h-12zM492 214h12v34h-12z" fill={edge} />
          <path d="M308 248h184l6 6H302z" fill="#000" opacity="0.16" />
          <path d="M290 192h220l14 18H276z" fill={face} />
          <rect x="276" y="210" width="248" height="8" fill={edge} />
        </Sheet>
      );
    },
  },
  {
    id: "plate",
    when: { plate: "*" },
    render: (c) => {
      const words = String(c.plate ?? "").trim();
      const w = Math.max(44, 18 + words.length * 6.2);
      return (
        <Sheet>
          <g className={GLIDE} style={{ transform: `translateX(${half(c) - 60 - w}px)` }}>
            <rect x="400" y="287.5" width={w} height="13" rx="2" fill="#d5b25e" />
            <text x={400 + w / 2} y="297.4" textAnchor="middle" fontSize="9.5" fontWeight="600" letterSpacing="0.3" fill="#4a3a12">
              {words}
            </text>
          </g>
        </Sheet>
      );
    },
  },
];

export default function ProductConfiguratorExample() {
  return (
    <div className="mx-auto w-full max-w-[1080px] p-3 sm:p-6">
      <ProductConfigurator
        name="Long desk"
        description="A thin top on two pairs of legs. Built to order and sent flat, with one key to put it together."
        groups={GROUPS}
        rules={RULES}
        layers={LAYERS}
        basePrice={39000}
        baseDays={3}
        defaultValue={{ top: "green", size: "m", legs: "wood", extras: ["shelf"] }}
        onAdd={() => new Promise((done) => setTimeout(done, 700))}
      />
    </div>
  );
}
