import { escapeHtml } from "./util";

/** Query fields the emailed link carries and the confirm form passes on to Better Auth's verify endpoint. */
export const CONFIRM_FIELDS = ["token", "callbackURL", "newUserCallbackURL", "errorCallbackURL"] as const;

/** Headers for the confirm page: no scripts, no framing, the token never leaks through Referer. */
export const CONFIRM_HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  // Not "no-referrer": with it, browsers send `Origin: null` on the button's POST and the origin check refuses it.
  // "same-origin" still keeps the token-bearing URL from leaking to any other site.
  "Referrer-Policy": "same-origin",
  "X-Frame-Options": "DENY",
};

/**
 * The page the emailed link opens: one button that posts the token. Opening the link alone (a mail scanner, a preview)
 * uses nothing up. Plain HTML, light and dark, no scripts.
 */
export function confirmPage(params: URLSearchParams): string {
  const hidden = CONFIRM_FIELDS.map((name) => {
    const v = params.get(name);
    return v === null ? "" : `<input type="hidden" name="${name}" value="${escapeHtml(v)}">`;
  }).join("");
  const missing = !params.get("token");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<meta name="color-scheme" content="light dark">
<title>Sign in to some-uiux</title>
<style>
:root{color-scheme:light dark;--bg:#f4f4f5;--card:#fff;--fg:#18181b;--muted:#52525b;--line:#e4e4e7;--btn:#18181b;--btn-fg:#fff}
@media (prefers-color-scheme:dark){:root{--bg:#09090b;--card:#18181b;--fg:#fafafa;--muted:#a1a1aa;--line:#27272a;--btn:#fafafa;--btn-fg:#18181b}}
*{box-sizing:border-box}
body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:24px;background:var(--bg);color:var(--fg);font:15px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
main{width:100%;max-width:400px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:28px}
.brand{margin:0 0 20px;font-size:14px;font-weight:600}
h1{margin:0 0 8px;font-size:20px;line-height:1.3;letter-spacing:-.01em}
p{margin:0 0 20px;color:var(--muted)}
button{width:100%;height:44px;border:0;border-radius:10px;background:var(--btn);color:var(--btn-fg);font:inherit;font-weight:600;cursor:pointer}
button:focus-visible{outline:2px solid #6366f1;outline-offset:2px}
a{color:inherit}
</style>
</head>
<body>
<main>
<p class="brand">some-uiux</p>
${
  missing
    ? `<h1>This link is incomplete</h1><p>Open the link from the email again, or ask for a new one on the site.</p><p><a href="/">Back to some-uiux</a></p>`
    : `<h1>Finish signing in</h1>
<p>Press the button to sign in on this device. The link works once and expires 10 minutes after it was sent.</p>
<form method="post" action="/api/sign-in/confirm">${hidden}<button type="submit" autofocus>Sign in to some-uiux</button></form>`
}
</main>
</body>
</html>`;
}
