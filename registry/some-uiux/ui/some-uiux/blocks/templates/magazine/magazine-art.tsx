"use client";
/** @registry part-of="template-magazine" */
/**
 * The drawings of one issue, printed in two colours: ink (currentColor) and the issue's spot colour (--spot). --plate is
 * the paper they sit on. Tone is a line screen instead of a grey, so they hold up in both themes and at any size.
 */
import { useId, type ComponentType, type ReactNode } from "react";

export interface ArtProps {
  className?: string;
  /** "slice" crops to fill its box, "meet" shows all of it. */
  fit?: "slice" | "meet";
}
export type ArtMap = Record<string, ComponentType<ArtProps>>;

function Sheet({ w, h, className, fit = "meet", anchor = "xMidYMid", children }: ArtProps & { w: number; h: number; anchor?: string; children: (screen: string) => ReactNode }) {
  const id = useId();
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio={`${anchor} ${fit}`} aria-hidden="true" focusable="false" className={className}>
      <defs>
        <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)">
          <rect width="6" height="2.6" fill="currentColor" />
        </pattern>
      </defs>
      {children(`url(#${id})`)}
    </svg>
  );
}

/** A cast iron arm: up from the seat, over in a loop, back to the post. */
const Arm = ({ x, white }: { x: number; white?: boolean }) => {
  const d = `M${x} 336V262q0-34 34-34h6q30 0 30 30v10q0 22-22 22h-8`;
  return (
    <g fill="none" strokeLinecap="round">
      {/* A gap of paper round it, so iron reads in front of wood. */}
      <path d={d} stroke="var(--spot)" strokeWidth="27" />
      <path d={d} stroke="currentColor" strokeWidth="15" />
      {white && <path d={d} stroke="var(--plate)" strokeWidth="6" />}
    </g>
  );
};
const Leg = ({ x }: { x: number }) => (
  <g fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round">
    <path d={`M${x} 172V352`} />
    <path d={`M${x} 352c0 48-6 74-22 104M${x + 30} 356c4 44 16 72 34 100`} />
    <path d={`M${x - 34} 458h26M${x + 52} 458h30`} />
  </g>
);

function BenchShape() {
  return (
    <g>
      {[110, 455, 800].map((x) => (
        <Leg key={x} x={x} />
      ))}
      <g fill="currentColor">
        <rect x="70" y="176" width="800" height="30" rx="4" />
        <rect x="70" y="216" width="800" height="30" rx="4" />
        <rect x="70" y="256" width="800" height="30" rx="4" />
        <path d="M84 322h772l10 16H74Z" />
        <rect x="58" y="344" width="824" height="30" rx="5" />
      </g>
      <Arm x={96} />
      <Arm x={441} white />
      <Arm x={786} />
    </g>
  );
}

/** A pigeon, who has no trouble with the arm. */
const Pigeon = ({ x, y, flip }: { x: number; y: number; flip?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`} fill="currentColor">
    <path d="M-46 8c16-26 34-40 54-42 4-20 16-30 30-28 12 2 18 12 16 24l12 5-13 5c-3 30-22 48-50 48-12 0-20-3-27-8Z" />
    <circle cx="39" cy="-46" r="3.4" fill="var(--spot)" />
    <path d="M4 18v16M16 18v16" stroke="currentColor" strokeWidth="4" />
  </g>
);

export function Bench(p: ArtProps) {
  return (
    <Sheet w={1000} h={560} anchor="xMidYMax" {...p}>
      {(screen) => (
        <>
          <g transform="matrix(1 0 -1.05 -0.42 482 650)">
            <g color="currentColor" opacity="0.9">
              <path d="M70 176h800v110H70ZM58 322h824v52H58ZM102 172h16v290h-16ZM447 172h16v290h-16ZM792 172h16v290h-16Z" fill={screen} />
            </g>
          </g>
          <BenchShape />
          <Pigeon x={478} y={186} />
        </>
      )}
    </Sheet>
  );
}

/** The figure in the article: the bench measured, and who does not fit on it. */
export function BenchPlan(p: ArtProps) {
  const dim = "fill-current text-[21px]";
  return (
    <Sheet w={1050} h={560} {...p}>
      {(screen) => (
        <>
          <g transform="translate(26 44)">
            {/* An adult of 172 cm against a bench of 180: 787 of its 824 units. */}
            <g fill="var(--spot)">
              <circle cx="116" cy="296" r="42" />
              <path d="M166 268q250-22 420 14l246 18q26 4 26 24t-26 20H176q-22 0-22-36t12-40Z" />
              <path d="M822 262q24-6 34 8l10 62h-34Z" />
            </g>
            <g fill="none" stroke="currentColor" strokeWidth="3">
              <rect x="70" y="176" width="800" height="30" rx="4" />
              <rect x="70" y="216" width="800" height="30" rx="4" />
              <rect x="58" y="344" width="824" height="30" rx="5" fill="var(--plate)" />
              {[96, 441, 786].map((x) => (
                <path key={x} d={`M${x - 7} 344V262q0-41 41-41h6q37 0 37 37v10q0 29-29 29h-8v-14h8q15 0 15-15v-10q0-23-23-23h-6q-27 0-27 27v82Z`} fill={x === 441 ? "currentColor" : "var(--plate)"} />
              ))}
              {[110, 455, 800].map((x) => (
                <path key={x} d={`M${x - 8} 374c0 40-6 60-22 86h18c14-26 20-46 20-86M${x + 22} 374c4 40 16 62 32 86h18c-18-28-30-50-34-86`} fill={screen} />
              ))}
            </g>
          </g>
          <g stroke="currentColor" strokeWidth="2">
            <path d="M84 92h824M84 78v28M908 78v28" />
            <path d="M146 158h314M146 146v24M460 146v24" />
            <path d="M942 388v116M930 388h24M930 504h24" />
            <path d="M20 504h940" />
          </g>
          <g className={dim}>
            <text x="496" y="80" textAnchor="middle">
              180 cm
            </text>
            <text x="303" y="146" textAnchor="middle">
              85 cm
            </text>
            <text x="960" y="453">
              45 cm
            </text>
          </g>
        </>
      )}
    </Sheet>
  );
}

export function Lift(p: ArtProps) {
  return (
    <Sheet w={640} h={760} {...p}>
      {(screen) => (
        <>
          <rect x="60" y="150" width="520" height="560" fill="currentColor" />
          <rect x="92" y="182" width="456" height="528" fill="var(--spot)" />
          {/* Inside: a rail, a stool with a cushion, and the umbrellas. */}
          <path d="M236 470h168" stroke="currentColor" strokeWidth="10" />
          <path d="M236 640h168v70H236Z" fill={screen} />
          <g stroke="currentColor" strokeWidth="9" strokeLinecap="round" fill="none">
            <path d="m276 580-16 126M340 580l16 126M268 650h80" />
            <path d="M388 706V560q0-16-13-16" />
          </g>
          <rect x="258" y="562" width="100" height="16" rx="8" fill="currentColor" />
          <rect x="264" y="546" width="88" height="18" rx="9" fill="var(--plate)" stroke="currentColor" strokeWidth="5" />
          <path d="M380 566h16l6 104q-14 12-28 0Z" fill="currentColor" />
          {/* Two leaves, half open. */}
          <g fill="var(--plate)" stroke="currentColor" strokeWidth="8">
            <path d="M92 182h140v528H92ZM408 182h140v528H408Z" />
          </g>
          <g fill={screen}>
            <path d="M118 212h88v210h-88ZM434 212h88v210h-88Z" />
          </g>
          <path d="M118 452h88v228h-88ZM434 452h88v228h-88Z" fill="none" stroke="currentColor" strokeWidth="5" />
          {/* The dial has two floors on it. */}
          <path d="M224 118a96 96 0 0 1 192 0Z" fill="var(--plate)" stroke="currentColor" strokeWidth="8" />
          <path d="m320 112-58-46" stroke="currentColor" strokeWidth="9" strokeLinecap="round" />
          <circle cx="320" cy="112" r="11" fill="currentColor" />
          <circle cx="246" cy="92" r="7" fill="currentColor" />
          <circle cx="394" cy="92" r="7" fill="currentColor" />
          <path d="M0 710h640" stroke="currentColor" strokeWidth="8" />
        </>
      )}
    </Sheet>
  );
}

const ring = (count: number, r: number, size: number, turn = 0) =>
  Array.from({ length: count }, (_, i) => {
    const a = ((i + turn) / count) * Math.PI * 2;
    return <circle key={`${r}-${i}`} cx={Math.round(Math.cos(a) * r * 10) / 10} cy={Math.round(Math.sin(a) * r * 10) / 10} r={size} />;
  });

function Rim({ letter, children }: { letter: string; children: ReactNode }) {
  return (
    <>
      <circle r="150" fill="currentColor" />
      <circle r="136" fill="none" stroke="var(--plate)" strokeWidth="4" />
      <g fill="var(--plate)">{children}</g>
      <circle r="31" fill="var(--spot)" />
      <text y="14" textAnchor="middle" fontWeight="800" className="text-[40px]" fill="var(--on-spot)">
        {letter}
      </text>
      <path d="M-13-150h26v20a13 13 0 0 1-26 0Z" fill="var(--plate)" />
    </>
  );
}
const Rings = () => (
  <Rim letter="W">
    {ring(12, 48, 7)}
    {ring(20, 72, 7, 0.5)}
    {ring(28, 96, 7)}
    {ring(36, 119, 7, 0.5)}
  </Rim>
);
const Wedges = () => (
  <Rim letter="S">
    {Array.from({ length: 16 }, (_, i) => (
      <path key={i} d="M42-5 122-20q8 20 2 40L46 9Z" transform={`rotate(${i * 22.5})`} />
    ))}
  </Rim>
);
const Grid = () => (
  <Rim letter="R">
    {Array.from({ length: 81 }, (_, i) => {
      const x = ((i % 9) - 4) * 27;
      const y = (Math.floor(i / 9) - 4) * 27;
      const d = Math.hypot(x, y);
      return d > 44 && d < 118 ? <rect key={i} x={x - 9} y={y - 9} width="18" height="18" rx="2" /> : null;
    })}
  </Rim>
);

export function Covers(p: ArtProps) {
  return (
    <Sheet w={640} h={560} {...p}>
      {(screen) => (
        <>
          {/* Setts, laid in rows, and one cover that has been there longer than they have. */}
          <g fill="none" stroke="currentColor" strokeWidth="3" opacity="0.55">
            {Array.from({ length: 9 }, (_, r) => (
              <path key={r} d={`M0 ${r * 70}H640${Array.from({ length: 8 }, (_, c) => `M${c * 92 + (r % 2) * 46} ${r * 70}v70`).join("")}`} />
            ))}
          </g>
          <circle cx="332" cy="294" r="224" fill={screen} />
          <g transform="translate(320 280) scale(1.42)">
            <circle r="156" fill="var(--plate)" />
            <Rings />
          </g>
        </>
      )}
    </Sheet>
  );
}

export function CoversPlate(p: ArtProps) {
  return (
    <Sheet w={1000} h={350} {...p}>
      {() => (
        <>
          <g transform="translate(168 175) scale(0.98)">
            <Rings />
          </g>
          <g transform="translate(500 175) scale(0.98)">
            <Wedges />
          </g>
          <g transform="translate(832 175) scale(0.98)">
            <Grid />
          </g>
        </>
      )}
    </Sheet>
  );
}

export function CrossingButton(p: ArtProps) {
  return (
    <Sheet w={520} h={520} {...p}>
      {(screen) => (
        <>
          <path d="M232 0h56v520h-56Z" fill="currentColor" />
          <path d="M288 0h20v520h-20Z" fill={screen} />
          <path d="M166 86h200q22 0 22 22v300q0 22-22 22H166q-22 0-22-22V108q0-22 22-22Z" fill={screen} transform="translate(24 16)" />
          <rect x="144" y="86" width="232" height="336" rx="20" fill="var(--plate)" stroke="currentColor" strokeWidth="9" />
          <rect x="172" y="114" width="176" height="74" rx="6" fill="currentColor" />
          <text x="260" y="166" textAnchor="middle" fontWeight="800" className="text-[42px]" fill="var(--spot)" style={{ letterSpacing: "0.08em" }}>
            WAIT
          </text>
          <circle cx="260" cy="306" r="76" fill="currentColor" />
          <circle cx="260" cy="300" r="60" fill="var(--spot)" stroke="var(--plate)" strokeWidth="5" />
        </>
      )}
    </Sheet>
  );
}

export function BallSign(p: ArtProps) {
  return (
    <Sheet w={520} h={520} {...p}>
      {(screen) => (
        <>
          <g fill="none" stroke="currentColor" strokeWidth="3" opacity="0.5">
            {Array.from({ length: 10 }, (_, r) => (
              <path key={r} d={`M0 ${r * 44}H520${Array.from({ length: 6 }, (_, c) => `M${c * 104 + (r % 2) * 52} ${r * 44}v44`).join("")}`} />
            ))}
          </g>
          <path d="M0 440h520v80H0Z" fill="currentColor" />
          <rect x="112" y="92" width="312" height="150" fill={screen} />
          <rect x="98" y="78" width="312" height="150" fill="var(--plate)" stroke="currentColor" strokeWidth="9" />
          <g fill="currentColor" fontWeight="800" className="text-[46px]" textAnchor="middle">
            <text x="254" y="144">
              NO BALL
            </text>
            <text x="254" y="196">
              GAMES
            </text>
          </g>
          <path d="M60 424Q150 210 330 268Q420 300 452 392" fill="none" stroke="currentColor" strokeWidth="5" strokeDasharray="2 14" strokeLinecap="round" />
          <circle cx="322" cy="262" r="40" fill="var(--spot)" stroke="currentColor" strokeWidth="8" />
          <path d="M296 238q26 18 24 62M348 234q-24 24 6 50" fill="none" stroke="currentColor" strokeWidth="6" />
        </>
      )}
    </Sheet>
  );
}

export function Stack(p: ArtProps) {
  return (
    <Sheet w={520} h={520} {...p}>
      {(screen) => (
        <>
          <path d="M0 476h520" stroke="currentColor" strokeWidth="8" />
          <path d="M66 476 470 476 520 430V120L446 60Z" fill={screen} opacity="0.7" />
          {Array.from({ length: 6 }, (_, i) => {
            const y = 404 - i * 70;
            const x = 40 + [0, 14, -8, 20, 4, -12][i]!;
            const top = i === 5;
            return (
              <g key={i} transform={`translate(${x} ${y})`}>
                <rect width="420" height="24" rx="4" fill={top ? "var(--spot)" : "currentColor"} stroke="currentColor" strokeWidth="6" />
                <path d="M34 24q0 26-14 46M200 24v46M386 24q0 26 14 46" stroke="currentColor" strokeWidth="12" fill="none" />
                <path d="M22 0v-20M210 0v-20M398 0v-20" stroke="currentColor" strokeWidth={top ? 12 : 0} />
              </g>
            );
          })}
        </>
      )}
    </Sheet>
  );
}

export function Fountain(p: ArtProps) {
  return (
    <Sheet w={520} h={520} {...p}>
      {(screen) => (
        <>
          <path d="M0 476h520" stroke="currentColor" strokeWidth="8" />
          <path d="M286 476 500 476 470 440 300 300Z" fill={screen} />
          <path d="M206 270h108l-16 206h-76Z" fill="currentColor" />
          <path d="M140 206h240q0 70-70 76H210q-70-6-70-76Z" fill="var(--plate)" stroke="currentColor" strokeWidth="9" />
          <path d="M196 206v-26q0-14 14-14h8" fill="none" stroke="currentColor" strokeWidth="14" strokeLinecap="round" />
          <path d="M226 164q70-96 112 38" fill="none" stroke="var(--spot)" strokeWidth="20" strokeLinecap="round" />
          <path d="M226 164q70-96 112 38" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="1 11" strokeLinecap="round" />
          <circle cx="260" cy="330" r="15" fill="var(--spot)" />
          <path d="M30 476v-26q40 20 80 0v26Z" fill="currentColor" />
        </>
      )}
    </Sheet>
  );
}

export function Lines(p: ArtProps) {
  return (
    <Sheet w={520} h={520} {...p}>
      {(screen) => (
        <>
          <path d="M0 520 214 60h92l214 460Z" fill="currentColor" />
          <path d="M306 60h40l174 330v130Z" fill={screen} />
          <path d="M62 520 220 60h6L104 520ZM132 520 230 60h6L174 520Z" fill="var(--spot)" />
          <path d="M392 520 300 60h5l125 460Z" fill="var(--plate)" opacity="0.9" />
          {/* A plane tree the line went round. */}
          <circle cx="438" cy="112" r="74" fill="currentColor" />
          <path d="M430 170h18v140h-18Z" fill="currentColor" />
          <g transform="translate(214 330)">
            <path d="M0 0h96v70H0Z" fill="var(--plate)" stroke="currentColor" strokeWidth="7" />
            <path d="M22 0v-30h52V0Z" fill="var(--spot)" stroke="currentColor" strokeWidth="7" />
            <path d="M96 12 150-52h26" fill="none" stroke="var(--plate)" strokeWidth="9" strokeLinecap="round" />
            <circle cx="20" cy="78" r="17" fill="var(--plate)" stroke="currentColor" strokeWidth="7" />
            <circle cx="78" cy="78" r="17" fill="var(--plate)" stroke="currentColor" strokeWidth="7" />
          </g>
        </>
      )}
    </Sheet>
  );
}

export const ART: ArtMap = {
  bench: Bench,
  "bench-plan": BenchPlan,
  lift: Lift,
  covers: Covers,
  "covers-plate": CoversPlate,
  button: CrossingButton,
  sign: BallSign,
  stack: Stack,
  fountain: Fountain,
  lines: Lines,
};
