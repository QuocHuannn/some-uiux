"use client";

import { DraftingRuler } from "@/components/ui/some-uiux/drafting-ruler/drafting-ruler";

export const title = "A floor plan, in metres";
export const flush = true;

/** A small flat, 10 by 6.2 metres, drawn at 100 to the metre. */
function Plan() {
  return (
    <svg viewBox="0 0 1200 800" role="img" aria-label="Plan of a flat: a living room with a kitchen, a hall, a bedroom and a bathroom" className="block w-full fill-none stroke-current text-foreground">
      <path d="M100 90H1100V710H100Z" className="fill-muted/70 stroke-none dark:fill-muted/40" />
      <path d="M640 400H1100V710H640Z" className="fill-foreground/[0.035] stroke-none" />
      {/* Furniture */}
      <g strokeWidth="2.5" className="fill-card stroke-foreground/35">
        <path d="M112 102H470V160H112Z" />
        <circle cx="176" cy="131" r="13" />
        <circle cx="216" cy="131" r="13" />
        <rect x="318" y="114" width="70" height="34" rx="8" />
        <rect x="318" y="246" width="190" height="92" rx="10" />
        {[352, 432].map((x) => (
          <g key={x}>
            <rect x={x} y="206" width="42" height="30" rx="9" />
            <rect x={x} y="348" width="42" height="30" rx="9" />
          </g>
        ))}
        <rect x="214" y="438" width="286" height="214" rx="6" strokeDasharray="7 6" className="fill-foreground/[0.03]" />
        <rect x="116" y="432" width="92" height="226" rx="18" />
        <path d="M144 444V646M144 545H206" />
        <circle cx="316" cy="545" r="46" />
        <rect x="430" y="470" width="76" height="76" rx="20" />
        <rect x="820" y="106" width="176" height="212" rx="12" />
        <rect x="834" y="118" width="70" height="44" rx="10" />
        <rect x="912" y="118" width="70" height="44" rx="10" />
        <path d="M820 186H996" />
        <rect x="1006" y="110" width="46" height="46" rx="6" />
        <rect x="764" y="110" width="46" height="46" rx="6" />
        <rect x="656" y="104" width="56" height="190" rx="4" />
        <rect x="1012" y="418" width="74" height="176" rx="26" />
        <rect x="1024" y="430" width="50" height="152" rx="20" />
        <rect x="894" y="412" width="78" height="46" rx="10" />
        <rect x="1030" y="640" width="54" height="44" rx="16" />
      </g>
      {/* Doors, and the way they open */}
      <g strokeWidth="2.5" className="stroke-foreground/45">
        <path d="M640 560H550A90 90 0 0 1 640 650" />
        <path d="M690 400V320A80 80 0 0 1 770 400" />
        <path d="M870 602H946A76 76 0 0 1 870 678" />
        <path d="M700 710V620A90 90 0 0 1 790 710" />
      </g>
      {/* Walls */}
      <g strokeWidth="20" strokeLinecap="square" className="stroke-foreground/85">
        <path d="M100 250V90H230M390 90H760M960 90H1100V480M1100 580V710H800M690 710H100V430" />
        <g strokeWidth="12">
          <path d="M640 96V552M640 658V704M640 400H682M778 400H1094M870 406V594M870 686V704" />
        </g>
      </g>
      {/* Windows */}
      <g strokeWidth="2.5" className="stroke-foreground/70">
        <path d="M240 83H380M240 97H380M770 83H950M770 97H950M93 262V420M107 262V420M1093 490V570M1107 490V570" />
      </g>
    </svg>
  );
}

export default function AFloorPlanExample() {
  return (
    <div className="mx-auto w-full max-w-[720px] px-5 py-8 sm:py-10">
      <DraftingRuler
        label="Plan of the flat"
        span={12}
        unit="m"
        length={6}
        defaultPose={{ x: 1.5, y: 4.75, angle: -6 }}
        defaultValue={[
          { id: "living", from: { x: 1.1, y: 6.8 }, to: { x: 6.3, y: 6.8 } },
          { id: "bedroom", from: { x: 6.5, y: 3.6 }, to: { x: 10.9, y: 3.6 } },
        ]}
      >
        <Plan />
      </DraftingRuler>
    </div>
  );
}
