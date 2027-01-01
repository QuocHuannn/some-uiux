import type { ReactNode } from "react";
import type { KitMode } from "@/content/kits";
import type { KitColours } from "./kit-data";

/** The kit's type: CSS font-family values, and what the fonts are. */
export interface KitType {
  heading: string;
  body: string;
  mono?: string;
  fonts: { name: string; role: string; license: string }[];
  /** What all of them weigh, KB; none for a draft. */
  kb?: number;
}

const SWATCHES: [keyof KitColours, string][] = [
  ["background", "Page"],
  ["foreground", "Text"],
  ["primary", "Button"],
  ["accent", "Accent"],
  ["muted", "Quiet fill"],
  ["border", "Line"],
];

/** A colour as people write it down: "oklch(0.97 0 0)" is "#f5f5f5", with its opacity behind it when it has one. */
function written(colour: string): string {
  const m = colour.match(/^oklch\(([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+%))?\)$/);
  if (!m) return colour;
  const [light, chroma, hue] = m.slice(1, 4).map(Number);
  const [a, b] = [chroma * Math.cos((hue * Math.PI) / 180), chroma * Math.sin((hue * Math.PI) / 180)];
  const l = (light + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const n = (light - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (light - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * n + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * n - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * n + 1.707614701 * s];
  const hex = rgb.map((v) => {
    const c = Math.min(1, Math.max(0, v));
    return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)).toString(16).padStart(2, "0");
  });
  return `#${hex.join("")}${m[4] ? ` ${m[4]}` : ""}`;
}

/** A kit's colours and fonts at work, in light and dark: the same few words, buttons and swatches twice. */
export function KitSpecimen({ name, tagline, theme, type, choice }: { name: string; tagline: string; theme: { name: string; colours: Record<KitMode, KitColours>; radius: number }; type: KitType; /** The choice of its colours, when it has two. */ choice: ReactNode }) {
  return (
    <section aria-labelledby="colours-type" className="kit-part">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h2 id="colours-type" className="site-h2">
          Its colours and type
        </h2>
        {choice}
      </div>
      <div className="kit-sheets">
        {(["light", "dark"] as const).map((m) => {
          const c = theme.colours[m];
          return (
            <div key={m} className="kit-sheet" style={{ background: c.background, color: c.foreground, fontFamily: type.body, colorScheme: m }}>
              <p className="kit-aa" style={{ fontFamily: type.heading }} aria-hidden="true">
                Aa
              </p>
              <div className="kit-words">
                <p style={{ fontFamily: type.heading }}>{tagline}</p>
                <p style={{ color: c["muted-foreground"] }}>
                  {theme.name}, {m}. <span lang="vi">Tiếng Việt đủ dấu.</span> 0123456789
                </p>
                <span style={{ background: c.primary, color: c["primary-foreground"], borderRadius: theme.radius }}>{name}</span>
              </div>
              <ul aria-label={`Colours, ${m}`}>
                {SWATCHES.map(([token, label]) => (
                  <li key={token}>
                    <i style={{ background: c[token], borderColor: c.border, borderRadius: theme.radius }} />
                    <b>{label}</b>
                    <span style={{ color: c["muted-foreground"], fontFamily: type.mono }}>{written(c[token])}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <p className="site-lead">
        {type.fonts.map((f) => `${f.name} for ${f.role} (${f.license})`).join(", ")}.{type.kb ? ` ${type.kb} KB for the whole kit, with Vietnamese.` : ""} {theme.radius ? `Corners of ${theme.radius} px.` : "Square corners."}
      </p>
    </section>
  );
}
