import { Ecc, QrCode, QrSegment } from "./qrcodegen";

export type QRCodeLevel = "L" | "M" | "Q" | "H";

const ECC: Record<QRCodeLevel, Ecc> = { L: Ecc.LOW, M: Ecc.MEDIUM, Q: Ecc.QUARTILE, H: Ecc.HIGH };
const LEVEL_OF = ["L", "M", "Q", "H"] as const;

/** Share of the codewords each level can rebuild when part of the code is damaged or covered. */
export const LEVEL_RECOVERY: Record<QRCodeLevel, string> = { L: "7%", M: "15%", Q: "25%", H: "30%" };

/**
 * Widest centre mark, as a share of the code's width: at most about 7% of the modules, a quarter of the 30% level H
 * rebuilds. Decoders still read codes with a cut-out 0.36 wide; this keeps a wide margin for blur, glare and wear.
 */
export const MAX_MARK = 0.27;

export type QrEncodeResult =
  | { status: "empty" }
  | { status: "too-long"; bytes: number }
  | {
      status: "ok";
      /** Modules per side, 21 (version 1) to 177 (version 40). */
      size: number;
      version: number;
      /** The level the code was made at; it can be higher than asked when the data fits anyway. */
      level: QRCodeLevel;
      dark: (x: number, y: number) => boolean;
    };

/** UTF-8 length of a string, the unit a QR byte segment counts in. */
export function utf8Length(text: string): number {
  return new TextEncoder().encode(text).length;
}

/**
 * Encode text at `level`. The smallest version that fits is used (at least `minVersion`), and the level is raised
 * for free when the data still fits that version. Never throws: empty text and text too long for any version
 * (2,953 bytes at level L, 1,273 at H) come back as a status.
 */
export function encodeQr(text: string, level: QRCodeLevel = "M", minVersion = 1): QrEncodeResult {
  if (text === "") return { status: "empty" };
  let qr: QrCode;
  try {
    qr = QrCode.encodeSegments(QrSegment.makeSegments(text), ECC[level], minVersion, 40);
  } catch {
    return { status: "too-long", bytes: utf8Length(text) };
  }
  return {
    status: "ok",
    size: qr.size,
    version: qr.version,
    level: LEVEL_OF[qr.errorCorrectionLevel.ordinal],
    dark: (x, y) => qr.getModule(x, y),
  };
}

/** A square of modules left light for the centre mark: top-left corner and side, in modules of the symbol. */
export interface QrHole {
  x: number;
  y: number;
  side: number;
}

/**
 * The centred hole for a mark `fraction` of the code wide (clamped to MAX_MARK). The side is odd like the code,
 * so the hole sits exactly on the module grid with the same number of modules on each side.
 */
export function markHole(size: number, fraction: number): QrHole {
  const f = Math.min(Math.max(fraction, 0), MAX_MARK);
  let side = Math.floor(size * f);
  if (side % 2 === 0) side -= 1;
  side = Math.max(side, 3);
  const x = (size - side) / 2;
  return { x, y: x, side };
}

/**
 * One SVG path for every dark module, offset by the quiet zone `margin`. Each row is drawn as horizontal runs, so
 * the path stays short and neighbouring modules never show a seam. Modules inside `hole` are skipped.
 */
export function qrPath(size: number, dark: (x: number, y: number) => boolean, margin: number, hole?: QrHole): string {
  const inHole = (x: number, y: number) => !!hole && x >= hole.x && x < hole.x + hole.side && y >= hole.y && y < hole.y + hole.side;
  let d = "";
  for (let y = 0; y < size; y++) {
    let x = 0;
    while (x < size) {
      if (!dark(x, y) || inHole(x, y)) {
        x++;
        continue;
      }
      const start = x;
      while (x < size && dark(x, y) && !inHole(x, y)) x++;
      d += `M${start + margin} ${y + margin}h${x - start}v1h-${x - start}z`;
    }
  }
  return d;
}

/**
 * Whole device pixels per module for a code `total` modules wide (quiet zone included) in a box `width` device pixels
 * wide, or null to scale it freely. Rounding up trims the quiet zone but leaves at least 3 modules of it (or all of a
 * smaller `quiet`); rounding down adds to it, and is taken when that costs at most 10% of the width, or always below
 * 6 px per module: there, free scaling mixes modules of n and n + 1 px, which decoders misread in dense codes. The
 * nearer of the two wins; with neither, the code scales freely.
 */
export function pixelFit(width: number, total: number, quiet: number): number | null {
  const m = width / total;
  const down = Math.floor(m);
  const up = Math.ceil(m);
  const fits: number[] = [];
  if (down >= 1 && (width - down * total <= width * 0.1 || (down >= 2 && m < 6))) fits.push(down);
  if (up > m && quiet - (up * total - width) / 2 / up >= Math.min(quiet, 3)) fits.push(up);
  if (fits.length === 0) return null;
  return fits.reduce((a, b) => (Math.abs(b * total - width) < Math.abs(a * total - width) ? b : a));
}
