"use client";

import { ProductConfigurator, type ConfigGroup, type ConfigLayer, type ConfigRule } from "@/components/ui/some-uiux/product-configurator/product-configurator";

export const title = "A cup with initials";
export const flush = true;

const GLAZE: Record<string, string> = { chalk: "#efece4", sky: "#a9c1cf", moss: "#7c8a62", brick: "#b4593f", night: "#2f3440" };
const GROUPS: ConfigGroup[] = [
  {
    id: "glaze",
    label: "Glaze",
    options: [
      { id: "chalk", label: "Chalk", swatch: GLAZE.chalk },
      { id: "sky", label: "Sky", swatch: GLAZE.sky },
      { id: "moss", label: "Moss", swatch: GLAZE.moss },
      { id: "brick", label: "Brick", swatch: GLAZE.brick, add: 200 },
      { id: "night", label: "Night", swatch: GLAZE.night, add: 200 },
    ],
  },
  {
    id: "form",
    label: "Form",
    options: [
      { id: "handle", label: "With a handle", description: "For tea. Holds 30 cl" },
      { id: "plain", label: "Without a handle", description: "For coffee. Holds 18 cl", add: -300 },
    ],
  },
  { id: "initials", label: "Initials", kind: "text", maxLength: 3, allow: /\p{L}/u, hint: "Up to three letters, pressed into the clay by hand.", add: 500, days: 20 },
];
const RULES: ConfigRule[] = [{ not: { form: "plain", initials: "*" }, because: "The small cup is too round to press letters into." }];

const LAYERS: ConfigLayer[] = [
  {
    id: "cup",
    render: (c) => {
      const fill = GLAZE[String(c.glaze)];
      const letters = String(c.initials ?? "");
      return (
        <svg viewBox="0 0 800 600" fill="none">
          <ellipse cx="400" cy="462" rx="170" ry="14" fill="#000" opacity="0.1" />
          {c.form === "handle" ? (
            <g>
              <path d="M520 250c84-14 96 128-14 128" stroke={fill} strokeWidth="24" strokeLinecap="round" />
              <path d="M270 190h260c0 110-10 200-36 250-6 12-16 18-30 18H336c-14 0-24-6-30-18-26-50-36-140-36-250z" fill={fill} />
              <path d="M270 190h260c0 110-10 200-36 250-6 12-16 18-30 18h-34c40-60 52-160 52-268H270z" fill="#000" opacity="0.08" />
              <ellipse cx="400" cy="190" rx="130" ry="20" fill={fill} />
              <ellipse cx="400" cy="191" rx="121" ry="15" fill="#000" opacity="0.28" />
            </g>
          ) : (
            <g>
              <path d="M300 270h200c4 90-6 150-34 180-6 6-12 8-20 8h-92c-8 0-14-2-20-8-28-30-38-90-34-180z" fill={fill} />
              <path d="M300 270h200c4 90-6 150-34 180-6 6-12 8-20 8h-26c34-46 40-110 38-188H300z" fill="#000" opacity="0.08" />
              <ellipse cx="400" cy="270" rx="100" ry="16" fill={fill} />
              <ellipse cx="400" cy="271" rx="92" ry="11.5" fill="#000" opacity="0.28" />
            </g>
          )}
          {letters && (
            <text x="394" y="352" textAnchor="middle" fontSize="58" fontWeight="600" letterSpacing="4" fill={c.glaze === "night" ? "#fff" : "#000"} opacity="0.3">
              {letters}
            </text>
          )}
        </svg>
      );
    },
  },
];

export default function CupExample() {
  return (
    <div className="mx-auto w-full max-w-[960px] p-3 sm:p-6">
      <ProductConfigurator name="Workshop cup" description="Thrown one by one, so no two are quite the same." groups={GROUPS} rules={RULES} layers={LAYERS} basePrice={2400} defaultValue={{ glaze: "brick", initials: "JM" }} currency="GBP" onAdd={() => new Promise((done) => setTimeout(done, 600))} addLabel="Order this cup" addedLabel="Ordered" />
    </div>
  );
}
