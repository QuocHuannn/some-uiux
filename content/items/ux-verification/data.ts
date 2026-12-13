import type { UxReport } from "@/components/ui/some-uiux/ux-verification/ux-verification";

/** Mock screenshots of a sign-up form, drawn as SVG: the evidence an agent would capture. */
const svg = (body: string, w = 800, h = 500) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-family="system-ui, sans-serif">${body}</svg>`)}`;

const chrome = `<rect width="800" height="500" fill="#f6f6f7"/><rect width="800" height="36" fill="#e9e9ec"/><circle cx="20" cy="18" r="5" fill="#c9c9cf"/><circle cx="38" cy="18" r="5" fill="#c9c9cf"/><circle cx="56" cy="18" r="5" fill="#c9c9cf"/><rect x="90" y="9" width="420" height="18" rx="9" fill="#fff"/><text x="104" y="22" font-size="11" fill="#71717a">app.lumen.dev/sign-up</text>`;
const card = (inner: string) => `${chrome}<rect x="230" y="70" width="340" height="390" rx="14" fill="#fff" stroke="#e4e4e7"/><text x="256" y="112" font-size="20" font-weight="600" fill="#18181b">Create your workspace</text><text x="256" y="134" font-size="12" fill="#71717a">Start a 14-day trial. No card needed.</text>${inner}`;
const field = (y: number, label: string, value: string, opts: { error?: string; focus?: boolean; hint?: string } = {}) =>
  `<text x="256" y="${y}" font-size="12" font-weight="500" fill="#27272a">${label}</text><rect x="256" y="${y + 8}" width="288" height="36" rx="8" fill="#fff" stroke="${opts.error ? "#dc2626" : opts.focus ? "#4f46e5" : "#d4d4d8"}" stroke-width="${opts.error || opts.focus ? 2 : 1}"/><text x="268" y="${y + 31}" font-size="13" fill="${value ? "#18181b" : "#a1a1aa"}">${value || opts.hint || ""}</text>${opts.error ? `<text x="256" y="${y + 60}" font-size="11.5" fill="#dc2626">${opts.error}</text>` : ""}`;
const button = (y: number, label: string, fill = "#4f46e5", ink = "#fff") => `<rect x="256" y="${y}" width="288" height="38" rx="8" fill="${fill}"/><text x="400" y="${y + 24}" font-size="13" font-weight="600" fill="${ink}" text-anchor="middle">${label}</text>`;

const EMPTY = svg(card(`${field(166, "Work email", "", { hint: "you@company.com" })}${field(236, "Password", "", { hint: "At least 8 characters" })}${button(310, "Create workspace")}<text x="400" y="376" font-size="12" fill="#71717a" text-anchor="middle">Already have one? Sign in</text>`));
const ERRORS = svg(card(`${field(166, "Work email", "sam@", { error: "Enter a full email, like sam@company.com" })}${field(256, "Password", "••••", { error: "Use at least 8 characters" })}${button(348, "Create workspace")}`));
const FOCUS = svg(card(`${field(166, "Work email", "sam@lumen.dev")}${field(236, "Password", "••••••••••", { focus: true })}${button(310, "Create workspace")}<rect x="250" y="238" width="300" height="48" rx="11" fill="none" stroke="#4f46e5" stroke-opacity=".35" stroke-width="4"/>`));
const PHONE = svg(
  `<rect width="800" height="500" fill="#e4e4e7"/><rect x="305" y="16" width="190" height="468" rx="26" fill="#18181b"/><rect x="313" y="24" width="174" height="452" rx="20" fill="#fff"/><text x="327" y="80" font-size="15" font-weight="600" fill="#18181b">Create your</text><text x="327" y="98" font-size="15" font-weight="600" fill="#18181b">workspace</text><rect x="327" y="124" width="146" height="30" rx="7" fill="#fff" stroke="#d4d4d8"/><rect x="327" y="166" width="146" height="30" rx="7" fill="#fff" stroke="#d4d4d8"/><rect x="327" y="212" width="146" height="32" rx="7" fill="#4f46e5"/><text x="400" y="232" font-size="11" font-weight="600" fill="#fff" text-anchor="middle">Create workspace</text><text x="327" y="268" font-size="9.5" fill="#c4c4c8">By signing up you agree to the terms</text>`,
);
const CONTRAST = svg(card(`${field(166, "Work email", "sam@lumen.dev")}${field(236, "Password", "••••••••••")}${button(310, "Create workspace")}<text x="400" y="376" font-size="12" fill="#c4c4c8" text-anchor="middle">By signing up you agree to the terms</text><rect x="276" y="360" width="248" height="24" rx="4" fill="none" stroke="#d97706" stroke-width="2" stroke-dasharray="5 4"/>`));

export const REPORT: UxReport = {
  title: "Sign-up form verified",
  subtitle: "app.lumen.dev/sign-up · 1280 × 800 and 390 × 844 · light theme",
  checks: [
    { id: "empty", title: "Empty form shows labels and a clear call to action", subtitle: "Both fields are labelled; the primary button is the only filled control.", action: "Opened /sign-up", status: "passed", screenshot: { src: EMPTY, alt: "Sign-up form with empty email and password fields and a Create workspace button" } },
    { id: "errors", title: "Invalid input explains how to fix it", subtitle: "Each error sits under its field, names the rule and is announced on submit.", action: "Typed sam@ and a 4-character password, pressed Create", status: "passed", screenshot: { src: ERRORS, alt: "Form with red error messages under the email and password fields" } },
    { id: "focus", title: "Keyboard focus is visible on every field", subtitle: "A 2px ring and a soft halo; Tab order follows the visual order.", action: "Pressed Tab three times", status: "passed", screenshot: { src: FOCUS, alt: "Password field focused with a purple ring" } },
    { id: "phone", title: "Fits a 390px phone without sideways scroll", subtitle: "The terms line under the button is too faint on a phone and wraps awkwardly.", action: "Resized to 390 × 844", status: "warning", screenshot: { src: PHONE, alt: "The form on a phone; the terms line is very light grey" } },
    { id: "contrast", title: "Terms text meets 4.5:1 contrast", subtitle: "Measured 1.9:1 (#c4c4c8 on white). Needs a darker grey such as #71717a.", action: "Sampled the terms line", status: "failed", screenshot: { src: CONTRAST, alt: "The terms line outlined in amber, light grey on white" } },
  ],
};
