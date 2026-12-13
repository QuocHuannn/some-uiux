import { latexText } from "./math";
import { boxOf, byId, connectorPoints, contentBox, isConnector, midPoint, pointsToPath, type BoardDoc, type NoteColor } from "./whiteboard-model";

const NOTE_FILL: Record<NoteColor, [string, string]> = {
  yellow: ["#fde68a", "#451a03"],
  green: ["#a7f3d0", "#022c22"],
  blue: ["#bae6fd", "#082f49"],
  pink: ["#fbcfe8", "#500724"],
  violet: ["#ddd6fe", "#2e1065"],
  gray: ["#e4e4e7", "#18181b"],
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Greedy word wrap by an average glyph width. */
export function wrapText(text: string, width: number, size: number): string[] {
  const max = Math.max(4, Math.floor(width / (size * 0.56)));
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      if (line && (line + " " + word).length > max) {
        out.push(line);
        line = word;
      } else line = line ? `${line} ${word}` : word;
    }
    out.push(line);
  }
  return out;
}

function textLines(lines: string[], x: number, y: number, size: number, anchor: "start" | "middle", fill: string, weight = 500) {
  const lh = size * 1.35;
  const y0 = y - ((lines.length - 1) * lh) / 2;
  return `<text x="${x}" text-anchor="${anchor}" font-family="ui-sans-serif, system-ui, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}">${lines.map((l, i) => `<tspan x="${x}" y="${y0 + i * lh + size * 0.35}">${esc(l)}</tspan>`).join("")}</text>`;
}

/** The board as a self-contained SVG (light colours), with 24 units of padding. Math is drawn as its plain text. */
export function boardToSvg(doc: BoardDoc): { svg: string; width: number; height: number } {
  const map = byId(doc);
  const box = contentBox(doc) ?? { x: 0, y: 0, w: 200, h: 120 };
  const pad = 24;
  const width = Math.ceil(box.w + pad * 2);
  const height = Math.ceil(box.h + pad * 2);
  const parts: string[] = [];
  for (const o of doc.objects) {
    if (isConnector(o)) continue;
    const { x, y, w, h } = boxOf(o, map);
    switch (o.type) {
      case "frame":
        parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#f5f5f5" stroke="#e5e5e5"/>`, textLines([o.title ?? ""], x + 12, y + 15, 12.5, "start", "#737373"));
        break;
      case "note": {
        const [bg, fg] = NOTE_FILL[o.color ?? "yellow"];
        parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${bg}"/>`, textLines(wrapText(o.text, w - 24, 14), x + w / 2, y + h / 2, 14, "middle", fg));
        break;
      }
      case "shape": {
        const fill = o.fill ? "#e5e5e5" : "#f3f3f3";
        if (o.shape === "ellipse") parts.push(`<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fill}" stroke="#737373" stroke-width="1.5"/>`);
        else if (o.shape === "diamond") parts.push(`<path d="M${x + w / 2} ${y}L${x + w} ${y + h / 2}L${x + w / 2} ${y + h}L${x} ${y + h / 2}Z" fill="${fill}" stroke="#737373" stroke-width="1.5"/>`);
        else parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="#737373" stroke-width="1.5"/>`);
        if (o.text) parts.push(textLines(wrapText(o.text, w - 24, 13), x + w / 2, y + h / 2, 13, "middle", "#171717"));
        break;
      }
      case "text": {
        const size = o.size ?? 14;
        if (o.ask || o.boxed) parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#ffffff" stroke="#e5e5e5"/>`);
        const pad2 = o.ask || o.boxed ? 12 : 0;
        parts.push(textLines(wrapText(o.text, w - pad2 * 2, size), x + pad2, y + (o.ask || o.boxed ? h / 2 : size), size, "start", o.muted ? "#737373" : "#171717"));
        break;
      }
      case "math":
        parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#ffffff" stroke="#e5e5e5"/>`, textLines([latexText(o.src)], x + w / 2, y + h / 2, o.size ?? 16, "middle", "#171717", 400));
        break;
      case "image":
        parts.push(`<image href="${esc(o.src)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>`);
        break;
      case "pen":
        parts.push(`<path d="${o.points.map((p, i) => `${i ? "L" : "M"}${x + p[0]} ${y + p[1]}`).join("")}" fill="none" stroke="#171717" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`);
        break;
    }
  }
  const defs = `<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M1 1l8 4-8 4" fill="none" stroke="#737373" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>`;
  for (const o of doc.objects) {
    if (!isConnector(o)) continue;
    const pts = connectorPoints(o, map);
    parts.push(`<path d="${pointsToPath(pts)}" fill="none" stroke="#737373" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"${o.dashed ? ' stroke-dasharray="5 5"' : ""}${o.arrow === false ? "" : ' marker-end="url(#a)"'}/>`);
    if (o.label) {
      const m = midPoint(pts);
      const lw = Math.max(18, o.label.length * 6.2 + 12);
      parts.push(`<rect x="${m.x - lw / 2}" y="${m.y - 10}" width="${lw}" height="20" rx="6" fill="#fff" stroke="#e5e5e5"/>`, textLines([o.label], m.x, m.y, 12, "middle", "#171717", 400));
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${box.x - pad} ${box.y - pad} ${width} ${height}"><rect x="${box.x - pad}" y="${box.y - pad}" width="${width}" height="${height}" fill="#ffffff"/>${defs}${parts.join("")}</svg>`;
  return { svg, width, height };
}

/** Rasterises the board's SVG at twice the size. Resolves null where there is no canvas (server). */
export async function boardToPng(doc: BoardDoc): Promise<Blob | null> {
  if (typeof document === "undefined") return null;
  const { svg, width, height } = boardToSvg(doc);
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width * 2;
    canvas.height = height * 2;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.scale(2, 2);
    ctx.drawImage(img, 0, 0, width, height);
    return await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Saves a blob or text as a file download. */
export function download(name: string, data: Blob | string, type = "text/plain") {
  const blob = typeof data === "string" ? new Blob([data], { type }) : data;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
