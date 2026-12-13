/** @registry part-of="agent-office" */
/**
 * Draws the boxes of Agent Office as SVG: three faces per box, then what is painted on them (screens, windows,
 * whiteboards, books, rack lights, a clock), plus the floor's seams, labels and the handoff paths.
 */
import type { ReactNode } from "react";
import { boxFaces, facePoint, faceQuad, floorTextTransform, iso, pathOf, wallTextTransform, type Box, type Decal, type Pt } from "./office-iso";
import type { Office } from "./office-layout";

const solid = (fill: string) => ({ fill, stroke: fill, strokeWidth: 0.6, strokeLinejoin: "round" as const });

/** One box: its left and right faces, its top, then its decals. */
export function drawBox(b: Box, key: string | number): ReactNode {
  const f = boxFaces(b);
  const style = b.alpha ? (fill: string) => ({ fill }) : solid;
  return (
    <g key={key}>
      {!b.flat && <path d={pathOf(f.left)} style={style(b.m.l)} />}
      {!b.flat && <path d={pathOf(f.right)} style={style(b.m.r)} />}
      <path d={pathOf(f.top)} style={style(b.m.t)} />
      {b.decals?.map((d, i) => drawDecal(b, d, i))}
    </g>
  );
}

const STICKIES = ["#fde68a", "#fbcfe8", "#bfdbfe", "#bbf7d0", "#fed7aa", "#ddd6fe"];
const BOOKS = ["#f97316", "#3b82f6", "#eab308", "#ef4444", "#10b981", "#a855f7", "#64748b"];
const LINE_W = [0.56, 0.34, 0.62, 0.3, 0.46];

function drawDecal(b: Box, d: Decal, key: number): ReactNode {
  switch (d.kind) {
    case "screen":
      return (
        <g key={key}>
          {d.lines.map((c, i) => {
            const v = 0.78 - i * 0.17;
            const u0 = 0.1 + (i % 2) * 0.08;
            return <path key={i} d={faceQuad(b, d.face, u0, Math.min(0.92, u0 + LINE_W[i % LINE_W.length]), v - 0.045, v + 0.045)} fill={c} opacity={0.9} />;
          })}
        </g>
      );
    case "window": {
      const len = d.face === "l" ? b.w : b.d;
      const du = 0.09 / len;
      const dv = 0.09 / b.h;
      const mid = (d.u0 + d.u1) / 2;
      return (
        <g key={key}>
          <path d={faceQuad(b, d.face, d.u0, d.u1, d.v0, d.v1)} style={{ fill: "var(--su-office-window-frame)" }} />
          <path d={faceQuad(b, d.face, d.u0 + du, mid - du / 2, d.v0 + dv, d.v1 - dv)} style={{ fill: "var(--su-office-window)" }} />
          <path d={faceQuad(b, d.face, mid + du / 2, d.u1 - du, d.v0 + dv, d.v1 - dv)} style={{ fill: "var(--su-office-window)" }} />
          <path d={faceQuad(b, d.face, d.u0 + du, mid - du / 2, d.v1 - dv - (d.v1 - d.v0) * 0.28, d.v1 - dv)} style={{ fill: "var(--su-office-window-glint)" }} />
        </g>
      );
    }
    case "board": {
      const bars = [0.45, 0.75, 0.55, 0.9];
      return (
        <g key={key}>
          {bars.map((h, i) => (
            <path key={`b${i}`} d={faceQuad(b, d.face, 0.08 + i * 0.075, 0.13 + i * 0.075, 0.18, 0.18 + h * 0.5)} fill={i === 3 ? "#f59e0b" : "#3b82f6"} opacity={i === 1 ? 0.7 : 1} />
          ))}
          {STICKIES.map((c, i) => {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const u = 0.46 + col * 0.16;
            const v = 0.56 - row * 0.32;
            return <path key={`s${i}`} d={faceQuad(b, d.face, u, u + 0.12, v, v + 0.26)} fill={c} />;
          })}
          <path d={faceQuad(b, d.face, 0.08, 0.36, 0.8, 0.84)} style={{ fill: "var(--su-office-ink)" }} opacity={0.35} />
        </g>
      );
    }
    case "books": {
      const out: ReactNode[] = [];
      for (let row = 0; row < 4; row++) {
        const v0 = 0.06 + row * 0.235;
        out.push(<path key={`r${row}`} d={faceQuad(b, d.face, 0.04, 0.96, v0 - 0.02, v0)} style={{ fill: "var(--su-office-ink)" }} opacity={0.18} />);
        let u = 0.08;
        for (let k = 0; u < 0.86; k++) {
          const w = 0.07 + ((row * 7 + k * 3) % 4) * 0.02;
          const h = 0.14 + ((row + k) % 3) * 0.025;
          if ((row + k) % 5 !== 4) out.push(<path key={`${row}-${k}`} d={faceQuad(b, d.face, u, u + w, v0, v0 + h)} fill={BOOKS[(row * 3 + k) % BOOKS.length]} />);
          u += w + 0.015;
        }
      }
      return <g key={key}>{out}</g>;
    }
    case "rack": {
      const out: ReactNode[] = [];
      for (const face of ["l", "r"] as const) {
        for (let i = 0; i < 9; i++) {
          const v = 0.1 + i * 0.095;
          out.push(<path key={`${face}s${i}`} d={faceQuad(b, face, 0.1, 0.9, v, v + 0.05)} fill="#ffffff" opacity={0.08} />);
          out.push(<path key={`${face}l${i}`} d={faceQuad(b, face, 0.12, 0.17, v + 0.012, v + 0.04)} fill={i % 3 === 1 ? "#60a5fa" : "#34d399"} />);
        }
      }
      return <g key={key}>{out}</g>;
    }
    case "tv":
      return (
        <g key={key}>
          <path d={faceQuad(b, d.face, 0.08, 0.5, 0.76, 0.82)} fill="#a78bfa" />
          <path d={faceQuad(b, d.face, 0.08, 0.36, 0.64, 0.68)} fill="#e5e7eb" opacity={0.6} />
          <path d={faceQuad(b, d.face, 0.08, 0.42, 0.54, 0.58)} fill="#e5e7eb" opacity={0.4} />
          <path d={faceQuad(b, d.face, 0.66, 0.86, 0.14, 0.48)} fill="#38bdf8" />
        </g>
      );
    case "clock": {
      const len = d.face === "l" ? b.w : b.d;
      const ru = 0.3 / len;
      const rv = 0.3 / b.h;
      const ring: Pt[] = Array.from({ length: 20 }, (_, i) => {
        const a = (i / 20) * Math.PI * 2;
        return facePoint(b, d.face, d.u + Math.cos(a) * ru, d.v + Math.sin(a) * rv);
      });
      const c = facePoint(b, d.face, d.u, d.v);
      const h1 = facePoint(b, d.face, d.u, d.v + rv * 0.65);
      const h2 = facePoint(b, d.face, d.u + ru * 0.5, d.v - rv * 0.15);
      return (
        <g key={key}>
          <path d={pathOf(ring)} fill="#fff" stroke="#3f3f46" strokeWidth={1.6} />
          <path d={`M${h1[0]} ${h1[1]}L${c[0]} ${c[1]}L${h2[0]} ${h2[1]}`} fill="none" stroke="#3f3f46" strokeWidth={1.4} strokeLinecap="round" />
        </g>
      );
    }
  }
}

/** The floor: slab, plank seams, window light, rugs and the desk's patch, and room labels on the floor. */
export function drawFloor(office: Office): ReactNode {
  const seams = office.planks.map(([a, b]) => `M${pt(iso(a[0], a[1]))}L${pt(iso(b[0], b[1]))}`).join("");
  return (
    <>
      {drawBox(office.slab, "slab")}
      <path d={seams} fill="none" style={{ stroke: "var(--su-office-plank)" }} strokeWidth={0.9} />
      {office.shafts.map((q, i) => (
        <path key={`l${i}`} d={pathOf(q.map((p) => iso(p[0], p[1])))} style={{ fill: "var(--su-office-shaft)" }} />
      ))}
      {office.flats.map((b, i) => drawBox(b, `flat${i}`))}
      {office.labels
        .filter((l) => l.at === "floor")
        .map((l) => (
          <text key={l.text} transform={floorTextTransform(l.x, l.y)} fontSize={24} fontWeight={500} style={{ fill: `color-mix(in oklab, ${l.color} 72%, var(--su-office-floor))` }}>
            {l.text}
          </text>
        ))}
    </>
  );
}

/** The Approval desk's name, drawn over the scene so no furniture hides it. */
export function drawDeskLabel(office: Office, approvalDesk: string): ReactNode {
  const [x, y] = iso(office.desk.x + 0.5, office.desk.y + 2.05);
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={11.5} fontWeight={600} letterSpacing="0.14em" style={{ fill: "var(--su-office-ink)", paintOrder: "stroke", stroke: "var(--su-office-floor)", strokeWidth: 3 }}>
      {approvalDesk.toUpperCase()}
    </text>
  );
}

/** The two back walls with their windows, boards and the room labels on them. */
export function drawWalls(office: Office): ReactNode {
  return (
    <>
      {office.walls.map((w, i) => drawBox(w, `wall${i}`))}
      {office.labels
        .filter((l) => l.at === "wall")
        .map((l) => (
          <text key={l.text} transform={wallTextTransform(l.x, l.y, l.z)} fontSize={22} fontWeight={500} style={{ fill: `color-mix(in oklab, ${l.color} 70%, var(--su-office-wall-2))` }}>
            {l.text}
          </text>
        ))}
    </>
  );
}

const pt = (p: Pt) => `${Math.round(p[0] * 10) / 10} ${Math.round(p[1] * 10) / 10}`;

/** A dashed path on the floor with an arrowhead at its end. */
export function drawHandoff(points: Pt[], key: string): ReactNode {
  if (points.length < 2) return null;
  const s = points.map((p) => iso(p[0], p[1], 0.03));
  const a = s[s.length - 2];
  const b = s[s.length - 1];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const ux = (b[0] - a[0]) / len;
  const uy = (b[1] - a[1]) / len;
  const head = `M${pt(b)}L${pt([b[0] - ux * 9 - uy * 5, b[1] - uy * 9 + ux * 5])}L${pt([b[0] - ux * 9 + uy * 5, b[1] - uy * 9 - ux * 5])}Z`;
  return (
    <g key={key} style={{ stroke: "var(--su-office-path)", fill: "var(--su-office-path)" }}>
      <path d={`M${s.map(pt).join("L")}`} fill="none" strokeWidth={1.8} strokeDasharray="6 5" strokeLinecap="round" />
      <path d={head} strokeWidth={1} strokeLinejoin="round" />
    </g>
  );
}

/** The palette, light by default and dark under the page's dark class (or theme="dark"). */
export const OFFICE_CSS = `
.su-office{--su-office-floor:#e8d6bc;--su-office-plank:#dccaae;--su-office-slab-l:#baab96;--su-office-slab-r:#d2c1aa;--su-office-wall:#e3ded6;--su-office-wall-2:#cbc7c1;--su-office-wall-top:#f3f0ec;--su-office-wall-end:#dad6d1;--su-office-window:#d3e6f2;--su-office-window-glint:#e6f1f8;--su-office-window-frame:#f6f5f2;--su-office-desk:#f7f4ef;--su-office-key:#dcd8d2;--su-office-chair:#8a837c;--su-office-screen:#272422;--su-office-mug:#e8590c;--su-office-glass:rgba(206,223,231,.42);--su-office-glass-frame:#9fb3bb;--su-office-plant:#4f9467;--su-office-plant-2:#5ea677;--su-office-pot:#b5afa7;--su-office-rack:#2c2a27;--su-office-carton:#cbbda9;--su-office-board:#f8f7f4;--su-office-sofa:#9fbaa9;--su-office-rug:#f4eee4;--su-office-shelf:#dacfbd;--su-office-lamp:#f0c05a;--su-office-patch:rgba(247,178,98,.42);--su-office-ink:#6f6a64;--su-office-path:#7a746d;--su-office-skin:#f3eee7;--su-office-legs:#2e2c31;--su-office-paper:#ffffff;--su-office-shaft:rgba(255,255,255,.4)}
.dark .su-office:not([data-theme=light]),.su-office[data-theme=dark]{--su-office-floor:color-mix(in oklab,var(--foreground) 6%,var(--card));--su-office-plank:color-mix(in oklab,var(--foreground) 9%,var(--card));--su-office-slab-l:color-mix(in oklab,var(--card) 55%,#000);--su-office-slab-r:color-mix(in oklab,var(--card) 70%,#000);--su-office-wall:color-mix(in oklab,var(--card) 70%,#000);--su-office-wall-2:color-mix(in oklab,var(--card) 82%,#000);--su-office-wall-top:color-mix(in oklab,var(--foreground) 9%,var(--card));--su-office-wall-end:color-mix(in oklab,var(--foreground) 4%,var(--card));--su-office-window:#1e293b;--su-office-window-glint:#26354b;--su-office-window-frame:color-mix(in oklab,var(--foreground) 14%,var(--card));--su-office-desk:color-mix(in oklab,var(--foreground) 19%,var(--card));--su-office-key:color-mix(in oklab,var(--foreground) 30%,var(--card));--su-office-chair:#57534e;--su-office-screen:#141312;--su-office-mug:#c2410c;--su-office-glass:rgba(148,163,184,.13);--su-office-glass-frame:#4d5359;--su-office-plant:#336f4a;--su-office-plant-2:#3d7d55;--su-office-pot:#3a3835;--su-office-rack:#1d1b19;--su-office-carton:#3d3730;--su-office-board:#85837f;--su-office-sofa:#3f5a4c;--su-office-rug:color-mix(in oklab,var(--foreground) 12%,var(--card));--su-office-shelf:#3d3730;--su-office-lamp:#c99a3a;--su-office-patch:rgba(245,158,11,.2);--su-office-ink:var(--muted-foreground);--su-office-path:color-mix(in oklab,var(--foreground) 55%,var(--card));--su-office-skin:#ddd6cc;--su-office-legs:#1c1b1f;--su-office-paper:#f4f4f5;--su-office-shaft:rgba(255,255,255,.025)}
`;
