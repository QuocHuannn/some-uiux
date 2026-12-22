"use client";
/** @registry part-of="template-portfolio" */

/**
 * The seven pieces in the default portfolio, drawn in code: flat cut shapes from one small tray of inks. Each fills its
 * viewBox edge to edge at the proportions of the real thing. `view` crops to a detail, `pencil` shows the drawing before
 * the colour went on. Swap them for your own SVG, an <img> or anything else that fills its box.
 */
import { useId, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

export interface ArtProps {
  /** Part of the piece to show, "x y w h" in its own units. Default the whole piece. */
  view?: string;
  /** The line drawing under the colour. */
  pencil?: boolean;
  className?: string;
  style?: CSSProperties;
  preserveAspectRatio?: string;
}

const INK = { night: "#16224a", blue: "#2b57c4", tomato: "#e0402a", yellow: "#f7bd14", mint: "#93d3bb", leaf: "#1f7a5a", pink: "#f4a9b8", paper: "#f7efdf", white: "#ffffff" } as const;
const HEAVY = "Futura, 'Century Gothic', 'URW Gothic', 'Trebuchet MS', ui-sans-serif, system-ui, sans-serif";

/** Lettering is part of the drawing: it keeps the width it was drawn at, whichever font the visitor has. */
const fit = (width: number) => ({ textLength: width, lengthAdjust: "spacingAndGlyphs" }) as const;

/** Everything unfilled and outlined, for the pencil stage. `--pencil` is the line width in the piece's units. */
export const PENCIL_CSS = `[data-su-pencil] g :is(path,circle,ellipse,rect,polygon,text){fill:none!important;stroke:#46535c!important;stroke-width:var(--pencil)!important;stroke-dasharray:none!important}`;

function Piece({ w, h, view, pencil, className, style, preserveAspectRatio = "xMidYMid meet", children }: ArtProps & { w: number; h: number; children: ReactNode }) {
  const id = useId();
  return (
    <svg viewBox={view ?? `0 0 ${w} ${h}`} aria-hidden="true" focusable="false" preserveAspectRatio={preserveAspectRatio} className={cn("block", className)} style={{ ...(pencil ? { "--pencil": Math.max(w, h) / 320 } : null), ...style } as CSSProperties} data-su-pencil={pencil ? "" : undefined}>
      <clipPath id={id}>
        <rect width={w} height={h} />
      </clipPath>
      <g clipPath={`url(#${id})`}>{children}</g>
    </svg>
  );
}

/* ── 1. A postage stamp, 2.6 × 3.5 cm ── */

const perforated = (() => {
  const [w, h, step, r] = [260, 350, 18, 6];
  const nx = Math.round(w / step);
  const ny = Math.round(h / step);
  const [sx, sy] = [w / nx, h / ny];
  let d = "M0 0";
  for (let i = 0; i < nx; i++) d += `h${(sx - 2 * r) / 2}a${r} ${r} 0 0 0 ${2 * r} 0h${(sx - 2 * r) / 2}`;
  for (let i = 0; i < ny; i++) d += `v${(sy - 2 * r) / 2}a${r} ${r} 0 0 0 0 ${2 * r}v${(sy - 2 * r) / 2}`;
  for (let i = 0; i < nx; i++) d += `h${-(sx - 2 * r) / 2}a${r} ${r} 0 0 0 ${-2 * r} 0h${-(sx - 2 * r) / 2}`;
  for (let i = 0; i < ny; i++) d += `v${-(sy - 2 * r) / 2}a${r} ${r} 0 0 0 0 ${-2 * r}v${-(sy - 2 * r) / 2}`;
  return `${d}Z`;
})();

export function KingfisherStamp(p: ArtProps) {
  const id = useId();
  return (
    <Piece w={260} h={350} {...p}>
      <clipPath id={`${id}a`}>
        <rect x="22" y="22" width="216" height="306" />
      </clipPath>
      <path d={perforated} fill={INK.paper} />
      <g clipPath={`url(#${id}a)`}>
        <rect x="22" y="22" width="216" height="306" fill={INK.yellow} />
        <circle cx="196" cy="74" r="30" fill={INK.paper} />
        <path d="M22 262c36-16 72-16 108 0s72 16 108 0v66H22Z" fill={INK.blue} />
        <path d="M22 290c36-14 72-14 108 0s72 14 108 0v38H22Z" fill={INK.night} />
        {/* The branch, then the bird on it. */}
        <path d="M22 236C84 222 150 226 238 206v14C150 240 84 238 22 250Z" fill={INK.night} />
        <path d="M150 150c34 22 44 62 26 104l-16-6c2-24-6-40-20-50Z" fill={INK.blue} />
        <path d="M96 118c-20 34-14 84 26 108 34-10 52-44 44-82Z" fill={INK.tomato} />
        <path d="M108 104c44-6 74 28 70 78-2 24-12 40-20 50-28-24-52-66-50-128Z" fill={INK.leaf} />
        <path d="M124 132c26 12 40 42 38 84-20-18-36-48-38-84Z" fill={INK.mint} />
        <circle cx="112" cy="104" r="39" fill={INK.leaf} />
        <path d="M80 100 26 118l56 8Z" fill={INK.night} />
        <path d="M78 112c14-8 30-6 40 4-10 14-28 18-42 8Z" fill={INK.tomato} />
        <path d="M128 112c14-2 22 4 24 16-14 4-24-2-24-16Z" fill={INK.white} />
        <circle cx="98" cy="94" r="7.5" fill={INK.white} />
        <circle cx="96.5" cy="94" r="4" fill={INK.night} />
        <path d="M116 224v14M132 226v12" stroke={INK.tomato} strokeWidth="5" strokeLinecap="round" />
        <text x="226" y="314" textAnchor="end" fontFamily={HEAVY} fontSize="38" fontWeight="700" fill={INK.white} {...fit(89)}>
          1.40
        </text>
      </g>
    </Piece>
  );
}

/* ── 2. A matchbox label, 3.6 × 5.4 cm ── */

export function MothMatches(p: ArtProps) {
  const wing = "M0 -6C-30 -78 -112 -104 -140 -70C-150 -28 -112 10 -60 14C-92 34 -92 74 -58 84C-30 84 -8 50 0 18Z";
  return (
    <Piece w={360} h={540} {...p}>
      <rect width="360" height="540" fill={INK.night} />
      <circle cx="180" cy="206" r="140" fill={INK.blue} />
      <circle cx="180" cy="206" r="96" fill={INK.tomato} />
      {/* The match. */}
      <path d="M171 300h18v150h-18Z" fill={INK.paper} />
      <path d="M180 178c34 44 48 74 40 104-6 24-22 38-40 38s-34-14-40-38c-8-30 6-60 40-104Z" fill={INK.yellow} />
      <path d="M180 232c16 24 22 38 18 54-3 12-10 18-18 18s-15-6-18-18c-4-16 2-30 18-54Z" fill={INK.paper} />
      {/* The moth. */}
      <g transform="translate(180 128)">
        <path d={wing} fill={INK.paper} />
        <path d={wing} fill={INK.paper} transform="scale(-1 1)" />
        {[1, -1].map((s) => (
          <g key={s} transform={`scale(${s} 1)`}>
            <circle cx="-92" cy="-42" r="22" fill={INK.pink} />
            <circle cx="-92" cy="-42" r="10" fill={INK.night} />
            <circle cx="-58" cy="52" r="12" fill={INK.pink} />
            <path d="M-6 -44C-14 -74 -34 -84 -48 -82" fill="none" stroke={INK.paper} strokeWidth="5" strokeLinecap="round" />
          </g>
        ))}
        <path d="M0 -50c14 0 17 24 15 56S8 76 0 84c-8-8-13-46-15-78S-14 -50 0 -50Z" fill={INK.night} />
        <path d="M-13 0h26M-13 18h26M-10 36h20" stroke={INK.yellow} strokeWidth="6" />
      </g>
      <text x="180" y="492" textAnchor="middle" fontFamily={HEAVY} fontSize="44" fontWeight="700" letterSpacing="1" fill={INK.yellow} {...fit(262)}>
        Night Shift
      </text>
      <path d="M0 0h360v540H0ZM14 14v512h332V14Z" fillRule="evenodd" fill={INK.yellow} />
    </Piece>
  );
}

/* ── 3. A book cover, 13 × 20 cm ── */

export function SaltRoadCover(p: ArtProps) {
  const walkers = [0, 1, 2, 3, 4];
  return (
    <Piece w={650} h={1000} {...p}>
      <rect width="650" height="1000" fill={INK.pink} />
      <circle cx="402" cy="452" r="206" fill={INK.tomato} />
      <path d="M0 470 128 392l92 46 118-92 122 104 92-40 98 62v140H0Z" fill={INK.night} />
      <path d="M128 392l92 46-36 32-46-18-42 24ZM338 346l122 104-56 6-52-44-40 34-32-14Z" fill={INK.white} />
      <path d="M0 560c120-40 260-30 380-6s190 20 270-14v460H0Z" fill={INK.paper} />
      <path d="M0 720c160-54 300-30 420 0s170 24 230 4v276H0Z" fill={INK.white} />
      {/* The road. */}
      <path d="M356 552c-40 26 116 44 74 84-46 44-270 44-256 118 12 64 250 74 262 246h-300C120 862-10 842 6 742 22 650 256 646 296 612c24-20-60-38 26-62Z" fill={INK.yellow} />
      <path d="M236 742c8 60 196 100 140 258h-70c40-130-130-160-116-246 8-52 150-60 210-96-46 40-170 44-164 84Z" fill={INK.pink} />
      {walkers.map((i) => (
        <g key={i} transform={`translate(${470 - i * 62} ${800 + i * 6}) scale(${1 + i * 0.12})`}>
          <path d="M-2 52 96 74l-88-14Z" fill={INK.mint} />
          <path d="M0 6c14 0 18 20 20 46H-18C-16 26-12 6 0 6Z" fill={i % 2 ? INK.tomato : INK.blue} />
          <circle cx="0" cy="-4" r="9" fill={INK.night} />
          {i % 2 === 0 && <path d="M-20-14h40l-8-10h-24Z" fill={INK.night} />}
        </g>
      ))}
      <text fontFamily={HEAVY} fontSize="104" fontWeight="700" fill={INK.night} letterSpacing="-2">
        <tspan x="46" y="134" {...fit(422)}>
          The Salt
        </tspan>
        <tspan x="46" y="234" {...fit(283)}>
          Road
        </tspan>
      </text>
      <text textAnchor="end" fontFamily={HEAVY} fontSize="27" fill={INK.night}>
        <tspan x="612" y="932" {...fit(44)}>
          Ilka
        </tspan>
        <tspan x="612" y="964" {...fit(184)}>
          Brandt-Mensah
        </tspan>
      </text>
    </Piece>
  );
}

/* ── 4. A record sleeve, 31.5 × 31.5 cm ── */

export function LowTideSleeve(p: ArtProps) {
  const rings = [470, 400, 330, 260, 190, 120];
  return (
    <Piece w={1000} h={1000} {...p}>
      <rect width="1000" height="1000" fill={INK.mint} />
      {/* A signal above the waterline, its reflection below. */}
      {rings.map((r, i) => (
        <path key={r} d={`M${500 - r} 620a${r} ${r} 0 0 1 ${2 * r} 0Z`} fill={[INK.night, INK.paper, INK.tomato, INK.paper, INK.yellow, INK.night][i]} />
      ))}
      <path d="M0 620h1000v380H0Z" fill={INK.blue} />
      {[
        [648, 440],
        [704, 372],
        [760, 296],
        [816, 214],
        [872, 128],
      ].map(([y, half], i) => (
        <path key={y} d={`M${500 - half!} ${y}q${half! / 4} -18 ${half! / 2} 0t${half! / 2} 0t${half! / 2} 0t${half! / 2} 0v24q${-half! / 4} 18 ${-half! / 2} 0t${-half! / 2} 0t${-half! / 2} 0t${-half! / 2} 0Z`} fill={[INK.night, INK.paper, INK.tomato, INK.paper, INK.yellow][i]} />
      ))}
      {/* The lightship that sends it. */}
      <path d="M392 600h216l-34 62H426Z" fill={INK.tomato} />
      <path d="M484 468h32v132h-32Z" fill={INK.paper} />
      <path d="M470 440h60v30h-60ZM500 408l34 32h-68Z" fill={INK.tomato} />
      <path d="M426 572h46v28h-46ZM528 580h40v20h-40Z" fill={INK.paper} />
      <text x="56" y="112" fontFamily={HEAVY} fontSize="68" fontWeight="700" letterSpacing="-1" fill={INK.night} {...fit(544)}>
        Low Tide Radio
      </text>
      <text x="944" y="956" textAnchor="end" fontFamily={HEAVY} fontSize="34" fill={INK.paper} {...fit(343)}>
        The Slack Water Band
      </text>
    </Piece>
  );
}

/* ── 5. A theatre poster, A1 ── */

export function FoxPoster(p: ArtProps) {
  return (
    <Piece w={1188} h={1682} {...p}>
      <rect width="1188" height="1682" fill={INK.night} />
      <circle cx="594" cy="940" r="520" fill={INK.blue} />
      {/* Ears, face, cheeks. */}
      <path d="M206 480 470 690 250 860Z" fill={INK.tomato} />
      <path d="M982 480 718 690l220 170Z" fill={INK.tomato} />
      <path d="M252 584 416 716 282 862Z" fill={INK.night} />
      <path d="M936 584 772 716l134 146Z" fill={INK.night} />
      <path d="M594 640c150 0 290 70 360 200-30 220-190 400-360 470-170-70-330-250-360-470 70-130 210-200 360-200Z" fill={INK.tomato} />
      <path d="M234 840c140 20 280 120 360 300 80-180 220-280 360-300-30 220-190 400-360 470-170-70-330-250-360-470Z" fill={INK.paper} />
      <path d="M594 640c30 90 40 200 0 320-40-120-30-230 0-320Z" fill={INK.yellow} />
      <path d="M376 890c40-46 100-44 134 4-48 22-96 20-134-4ZM812 890c-40-46-100-44-134 4 48 22 96 20 134-4Z" fill={INK.night} />
      <path d="M524 1196c40-30 100-30 140 0-10 46-40 72-70 80-30-8-60-34-70-80Z" fill={INK.night} />
      {/* The key, held politely. */}
      <g transform="translate(0 92)">
        <path d="M580 1290h28v196h-28Z" fill={INK.yellow} />
        <path d="M608 1396h64v26h-64ZM608 1442h44v26h-44Z" fill={INK.yellow} />
        <path fillRule="evenodd" d="M594 1200a66 66 0 1 0 0 132 66 66 0 1 0 0-132Zm0 34a32 32 0 1 1 0 64 32 32 0 1 1 0-64Z" fill={INK.yellow} />
      </g>
      <path d="M476 1276c76 40 160 40 236 0-24 48-66 74-118 84-52-10-94-36-118-84Z" fill={INK.paper} />
      <text fontFamily={HEAVY} fontSize="126" fontWeight="700" letterSpacing="-4" fill={INK.yellow}>
        <tspan x="70" y="196" {...fit(492)}>
          The Fox
        </tspan>
        <tspan x="70" y="342" {...fit(1008)}>
          Returns the Key
        </tspan>
      </text>
      <text fontFamily={HEAVY} fontSize="44" fill={INK.paper}>
        <tspan x="70" y="1560" {...fit(409)}>
          Pump House Theatre
        </tspan>
        <tspan x="70" y="1616" {...fit(326)}>
          3 to 26 October
        </tspan>
      </text>
      <text x="1118" y="1616" textAnchor="end" fontFamily={HEAVY} fontSize="44" fill={INK.paper} {...fit(303)}>
        Doors at 19:30
      </text>
    </Piece>
  );
}

/* ── 6. A shop window, 240 × 210 cm ── */

const PEAR = "M0 -300C60 -300 92 -236 104 -160C120 -60 210 -10 210 120C210 250 110 320 0 320S-210 250 -210 120C-210 -10 -120 -60 -104 -160C-92 -236 -60 -300 0 -300Z";
export function GreengrocerWindow(p: ArtProps) {
  return (
    <Piece w={2400} h={2100} {...p}>
      <rect width="2400" height="2100" fill={INK.night} />
      <rect x="70" y="70" width="2260" height="1660" fill="#dfeef0" />
      <path d="M70 70h620L70 1180ZM1010 70h260L560 1730H300Z" fill={INK.white} opacity=".55" />
      <path d="M70 1500c300-60 560-40 820-10s760 50 1440-30v270H70Z" fill={INK.mint} />
      {/* Pears. */}
      <g transform="translate(560 1286) scale(1.3)">
        <path d={PEAR} fill={INK.yellow} />
        <path d="M0 -300C60 -300 92 -236 104 -160C120 -60 210 -10 210 120C210 250 110 320 0 320C90 200 110 -60 0 -300Z" fill={INK.leaf} opacity=".9" />
        <path d="M-10-296c-4-50 8-84 40-112l26 18c-24 24-34 50-34 92Z" fill={INK.night} />
        <path d="M30-352c50-60 130-66 190-24-46 56-128 66-190 24Z" fill={INK.leaf} />
      </g>
      {/* Half a lemon. */}
      <g transform="translate(1220 1330)">
        <circle r="330" fill={INK.yellow} />
        <circle r="286" fill={INK.paper} />
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} transform={`rotate(${i * 40})`} d="M0 -34 74 -222C44 -262 -44 -262 -74 -222Z" fill={INK.yellow} stroke={INK.yellow} strokeWidth="18" strokeLinejoin="round" />
        ))}
      </g>
      {/* Radishes. */}
      <g transform="translate(1890 1130)">
        <path d="M0 40C170 40 240 130 224 250C204 380 60 420 0 560C-60 420 -204 380 -224 250C-240 130 -170 40 0 40Z" fill={INK.tomato} />
        <path d="M-150 356C-70 430 -30 480 0 560C30 480 70 430 150 356C80 400 -80 400 -150 356Z" fill={INK.paper} />
        <path d="M-150 190c14-50 50-84 96-92" fill="none" stroke={INK.pink} strokeWidth="24" strokeLinecap="round" />
        {[-52, -20, 14, 46].map((a, i) => (
          <path key={a} transform={`translate(0 90) rotate(${a})`} d="M-16 0C-20 -160 -130 -260 -110 -430C-92 -560 40 -580 86 -470C130 -350 20 -200 16 0Z" fill={i % 2 ? INK.leaf : "#2f9a72"} />
        ))}
      </g>
      {/* The snail who came for the lettering. */}
      <g transform="translate(1290 420)">
        <path d="M-250 170C-120 150 120 170 230 150C300 134 300 30 340 0C372 -20 420 4 412 60C400 160 330 220 200 224H-190C-230 222 -258 196 -250 170Z" fill={INK.pink} />
        <path d="M356 8 330 -92M392 6l28-92" stroke={INK.pink} strokeWidth="16" strokeLinecap="round" />
        <circle cx="328" cy="-96" r="18" fill={INK.night} />
        <circle cx="422" cy="-90" r="18" fill={INK.night} />
        <circle cx="20" cy="30" r="186" fill={INK.tomato} />
        <circle cx="32" cy="40" r="134" fill={INK.yellow} />
        <circle cx="44" cy="50" r="86" fill={INK.tomato} />
        <circle cx="54" cy="58" r="42" fill={INK.yellow} />
      </g>
      <text x="170" y="390" fontFamily={HEAVY} fontSize="280" fontWeight="700" letterSpacing="-8" fill={INK.night} {...fit(710)}>
        Slow
      </text>
      <text x="170" y="640" fontFamily={HEAVY} fontSize="280" fontWeight="700" letterSpacing="-8" fill={INK.tomato} {...fit(577)}>
        fruit
      </text>
      {/* The riser under the glass, and the door frame's edge. */}
      <rect x="70" y="1800" width="2260" height="230" fill={INK.leaf} />
      <path d="M130 1850h640v130H130ZM880 1850h640v130H880ZM1630 1850h640v130H1630Z" fill={INK.night} opacity=".28" />
    </Piece>
  );
}

/* ── 7. A gable wall, 9 × 12 m ── */

function Pane({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width="190" height="280" fill={INK.paper} />
      <rect x={x + 16} y={y + 16} width="158" height="248" fill="#5b6f86" />
      <path d={`M${x + 95} ${y + 16}v248M${x + 16} ${y + 140}h158`} stroke={INK.paper} strokeWidth="12" />
    </g>
  );
}

export function HeronWall(p: ArtProps) {
  const id = useId();
  const wall = "M0 2400V760L900 40L1800 760V2400Z";
  return (
    <Piece w={1800} h={2400} {...p}>
      <clipPath id={`${id}w`}>
        <path d={wall} />
      </clipPath>
      <path d="M1230 60h190v420h-190Z" fill="#8f5a48" />
      <path d="M1210 40h230v50h-230Z" fill="#6f4437" />
      <path d={wall} fill={INK.pink} />
      <g clipPath={`url(#${id}w)`}>
        <circle cx="1120" cy="900" r="420" fill={INK.yellow} />
        <path d="M0 1780c300-70 600-40 900 0s600 60 900-10v630H0Z" fill={INK.blue} />
        <path d="M0 1960c300-60 600-34 900 0s600 50 900-6v446H0Z" fill={INK.night} />
        {/* Reeds. */}
        {[
          [120, 1180, -4],
          [220, 1360, 3],
          [320, 1240, 6],
          [1500, 1300, -5],
          [1610, 1160, 2],
          [1700, 1380, 5],
        ].map(([x, y, a]) => (
          <g key={x} transform={`rotate(${a} ${x} 2100)`}>
            <path d={`M${x! - 9} 2200V${y}h18V2200Z`} fill={INK.leaf} />
            <path d={`M${x! - 28} ${y! + 210}V${y}a28 28 0 0 1 56 0V${y! + 210}a28 28 0 0 1 -56 0Z`} fill={INK.tomato} />
            <path d={`M${x} 2160C${x! + 30} 1960 ${x! + 90} 1840 ${x! + 150} 1780C${x! + 130} 1920 ${x! + 70} 2060 ${x! + 14} 2160Z`} fill={INK.leaf} />
          </g>
        ))}
        {/* The heron. */}
        <path d="M830 1660h30v560h-30ZM990 1640h30v600h-30Z" fill={INK.tomato} />
        <path d="M800 2210h110l24 24H776ZM960 2230h110l24 24H936Z" fill={INK.tomato} />
        <path d="M640 1240C700 1080 900 1040 1080 1130C1280 1230 1420 1420 1500 1700C1320 1640 1200 1720 1000 1720C780 1720 600 1520 640 1240Z" fill={INK.paper} />
        <path d="M820 1230C1000 1180 1200 1290 1300 1420C1400 1550 1440 1640 1500 1700C1300 1620 1160 1660 1010 1600C860 1540 780 1380 820 1230Z" fill={INK.night} />
        <path d="M900 1300C1060 1280 1200 1370 1290 1500C1160 1500 980 1460 900 1300Z" fill={INK.blue} />
        <path d="M650 1330C560 1180 700 1040 760 920C820 800 800 640 660 600C600 584 540 600 510 640L560 700C620 670 690 700 690 780C690 900 500 1010 500 1210C500 1330 560 1420 660 1470Z" fill={INK.paper} />
        <path d="M680 590C590 540 480 570 450 660C500 740 640 730 700 680C740 650 730 616 680 590Z" fill={INK.paper} />
        <path d="M470 630 120 716l360 14C500 700 490 660 470 630Z" fill={INK.tomato} />
        <path d="M560 590c80-60 200-40 300 50-110-20-190-20-260 10Z" fill={INK.night} />
        <circle cx="556" cy="644" r="20" fill={INK.night} />
        <path d="M560 1180c-20 90 0 160 40 210M600 1120c-20 90 0 170 50 240" fill="none" stroke={INK.night} strokeWidth="14" strokeLinecap="round" />
        <path d="M720 2170c120 36 320 36 440 0M640 2230c180 50 440 50 620 0" fill="none" stroke={INK.mint} strokeWidth="16" strokeLinecap="round" />
        <Pane x={1330} y={820} />
        <Pane x={240} y={900} />
        <Pane x={1420} y={1900} />
      </g>
      <path d="M0 760 900 40l900 720v70L900 122 0 830Z" fill="#54606b" />
    </Piece>
  );
}
