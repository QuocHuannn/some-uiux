/**
 * Painterly landscapes for the Hero Atmospheric demos, drawn as SVG (no photos): layered hills with watercolour edges
 * from a turbulence displacement, hazy distance from a blur, and a pale sky at the top that the hero's sky veil melts
 * into. Each is a data URL so the demo needs no network.
 */

interface Layer {
  d: string;
  fill: string;
  blur?: number;
  wash?: boolean;
  opacity?: number;
}

interface Scene {
  sky: [string, string, string];
  sun?: { cx: number; cy: number; r: number; color: string; opacity: number };
  layers: Layer[];
  specks?: { color: string; count: number; y0: number; seed: number }[];
}

function rnd(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function svg(scene: Scene): string {
  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">`,
    `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${scene.sky[0]}"/><stop offset=".55" stop-color="${scene.sky[1]}"/><stop offset="1" stop-color="${scene.sky[2]}"/></linearGradient>`,
    `<filter id="w" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".012 .03" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="26"/></filter>`,
    `<filter id="t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -.9 .62"/><feComposite in2="SourceGraphic" operator="in"/></filter>`,
    `<filter id="b8"><feGaussianBlur stdDeviation="8"/></filter><filter id="b3"><feGaussianBlur stdDeviation="3"/></filter></defs>`,
    `<rect width="1600" height="1000" fill="url(#s)"/>`,
  );
  if (scene.sun) parts.push(`<circle cx="${scene.sun.cx}" cy="${scene.sun.cy}" r="${scene.sun.r}" fill="${scene.sun.color}" opacity="${scene.sun.opacity}" filter="url(#b8)"/>`);
  for (const l of scene.layers) {
    const f = l.blur ? (l.blur > 4 ? "url(#b8)" : "url(#b3)") : l.wash === false ? "" : "url(#w)";
    parts.push(`<g opacity="${l.opacity ?? 1}"${f ? ` filter="${f}"` : ""}><path d="${l.d}" fill="${l.fill}"/></g>`);
    if (!l.blur && l.wash !== false) parts.push(`<path d="${l.d}" fill="${l.fill}" filter="url(#t)" opacity=".5"/>`);
  }
  for (const s of scene.specks ?? []) {
    const r = rnd(s.seed);
    for (let i = 0; i < s.count; i++) {
      const y = s.y0 + r() * (1000 - s.y0);
      const x = r() * 1600;
      const k = 1 + ((y - s.y0) / (1000 - s.y0)) * 2.6;
      parts.push(`<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(k * (0.7 + r())).toFixed(1)}" ry="${(k * 0.7).toFixed(1)}" fill="${s.color}" opacity="${(0.55 + r() * 0.4).toFixed(2)}"/>`);
    }
  }
  parts.push("</svg>");
  return `data:image/svg+xml;utf8,${encodeURIComponent(parts.join(""))}`;
}

export const MEADOW = svg({
  sky: ["#f8f6f1", "#f1eee6", "#e8e6d9"],
  layers: [
    { d: "M0 560 C180 520 300 480 460 500 C620 520 700 470 860 480 C1040 490 1160 440 1330 470 C1450 490 1540 470 1600 480 V1000 H0Z", fill: "#c6cbbf", blur: 8, opacity: 0.8 },
    { d: "M0 600 C200 560 360 590 520 570 C700 548 820 600 1000 580 C1180 560 1320 590 1600 560 V1000 H0Z", fill: "#a9b394" },
    { d: "M0 660 C160 630 300 650 470 640 C640 630 760 670 940 650 C1120 630 1300 680 1600 640 V1000 H0Z", fill: "#8f9e6c" },
    { d: "M0 720 C220 690 420 720 640 705 C860 690 1060 735 1260 715 C1420 700 1520 720 1600 712 V1000 H0Z", fill: "#b5b36d" },
    { d: "M0 800 C260 770 520 800 760 790 C1000 780 1240 815 1600 785 V1000 H0Z", fill: "#a7a35b" },
    { d: "M560 1000 C640 930 760 880 880 840 C960 812 1020 800 1060 790 C1020 806 960 830 900 864 C800 920 720 960 700 1000Z", fill: "#d9c9a4", wash: false, opacity: 0.85 },
    { d: "M0 880 C300 850 560 900 820 880 C1080 860 1340 905 1600 870 V1000 H0Z", fill: "#8c9150" },
  ],
  specks: [
    { color: "#fbf7ee", count: 160, y0: 760, seed: 11 },
    { color: "#e7c25a", count: 70, y0: 780, seed: 23 },
  ],
});

export const VALLEY = svg({
  sky: ["#f6f6f3", "#eef0ed", "#dde4e2"],
  layers: [
    { d: "M0 520 L180 420 L300 470 L460 360 L620 470 L760 410 L900 480 L1080 380 L1240 470 L1400 410 L1600 480 V1000 H0Z", fill: "#b8c4c6", blur: 8, opacity: 0.85 },
    { d: "M0 600 L160 520 L320 580 L520 500 L700 600 L880 540 L1060 610 L1240 530 L1420 600 L1600 560 V1000 H0Z", fill: "#94a8ab" },
    { d: "M0 680 C200 640 380 690 600 660 C820 630 1000 700 1220 670 C1400 646 1520 670 1600 660 V1000 H0Z", fill: "#7f9886" },
    { d: "M640 1000 C700 900 780 820 820 760 C840 730 860 720 900 712 C870 730 860 760 860 800 C860 880 900 940 980 1000Z", fill: "#c9d6d4", wash: false, opacity: 0.9 },
    { d: "M0 760 C240 720 440 770 620 750 L600 1000 H0Z M1000 760 C1200 730 1400 780 1600 740 V1000 H980Z", fill: "#5f7d63" },
    { d: "M0 860 C220 830 420 870 560 860 L520 1000 H0Z M1060 860 C1260 830 1440 880 1600 850 V1000 H1060Z", fill: "#4c6a50" },
  ],
  specks: [{ color: "#eef0e4", count: 90, y0: 800, seed: 5 }],
});

export const DUSK = svg({
  sky: ["#f7f1ea", "#f0dccb", "#e0b597"],
  sun: { cx: 1080, cy: 560, r: 90, color: "#f4c08e", opacity: 0.85 },
  layers: [
    { d: "M0 580 C200 540 380 560 560 530 C760 500 900 560 1100 540 C1300 520 1440 550 1600 530 V1000 H0Z", fill: "#c79c8c", blur: 8, opacity: 0.85 },
    { d: "M0 650 C220 610 420 640 620 620 C840 598 1000 650 1220 630 C1400 614 1520 630 1600 620 V1000 H0Z", fill: "#a07a77" },
    { d: "M0 730 C240 700 460 730 700 715 C940 700 1140 740 1380 720 C1480 712 1560 720 1600 716 V1000 H0Z", fill: "#7c5e63" },
    { d: "M0 830 C300 800 560 840 840 825 C1120 810 1360 845 1600 820 V1000 H0Z", fill: "#5e4752" },
  ],
  specks: [{ color: "#f2c79c", count: 60, y0: 820, seed: 17 }],
});

export const MORNING = svg({
  sky: ["#f8f6f1", "#f2efe8", "#e7e4da"],
  layers: [
    { d: "M0 600 C240 560 420 590 640 560 C860 530 1040 590 1260 570 C1420 556 1520 570 1600 566 V1000 H0Z", fill: "#cdd2c8", blur: 8 },
    { d: "M0 690 C220 650 460 690 700 670 C940 650 1140 700 1380 680 C1480 672 1560 680 1600 676 V1000 H0Z", fill: "#b3bba3" },
    { d: "M0 790 C300 760 560 800 840 785 C1120 770 1360 805 1600 780 V1000 H0Z", fill: "#9aa585" },
    { d: "M0 890 C320 860 600 900 900 885 C1200 870 1420 900 1600 880 V1000 H0Z", fill: "#86916f" },
  ],
});

export const NIGHT = svg({
  sky: ["#0a0d14", "#0d1220", "#1a1c27"],
  sun: { cx: 520, cy: 720, r: 220, color: "#7a4527", opacity: 0.45 },
  layers: [
    { d: "M0 640 C240 600 420 630 640 600 C860 572 1040 630 1260 610 C1420 596 1520 610 1600 606 V1000 H0Z", fill: "#1d2333", blur: 8 },
    { d: "M0 720 C220 690 460 720 700 705 C940 690 1140 730 1380 712 C1480 705 1560 712 1600 709 V1000 H0Z", fill: "#181d2b" },
    { d: "M0 810 C300 780 560 820 840 805 C1120 790 1360 825 1600 800 V1000 H0Z", fill: "#131724" },
    { d: "M0 900 C320 870 600 910 900 895 C1200 880 1420 910 1600 890 V1000 H0Z", fill: "#0e111b" },
  ],
  specks: [{ color: "#d79660", count: 26, y0: 820, seed: 31 }],
});
