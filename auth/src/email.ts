import { escapeHtml } from "./util";

/** The sign-in email: one clear button, the plain link as a fallback, and when it expires. */
export function magicLinkEmail({ url, site, minutes }: { url: string; site: string; minutes: number }) {
  const subject = "Your sign-in link for some-uiux";
  const href = escapeHtml(url);
  const host = escapeHtml(site);
  const text = [
    "Sign in to some-uiux",
    "",
    "Open this link to finish signing in:",
    url,
    "",
    `The link expires in ${minutes} minutes and works once.`,
    "If you did not ask for it, ignore this email: nothing happens until the link is opened.",
    "",
    `- some-uiux (${site})`,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${subject}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b;">
<div style="display:none;max-height:0;overflow:hidden;">Your link expires in ${minutes} minutes.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid #e4e4e7;border-radius:12px;">
<tr><td style="padding:32px 32px 8px 32px;">
<p style="margin:0 0 24px 0;font-size:14px;font-weight:600;letter-spacing:-0.01em;color:#18181b;">some-uiux</p>
<h1 style="margin:0 0 12px 0;font-size:20px;line-height:28px;font-weight:600;color:#18181b;">Sign in to some-uiux</h1>
<p style="margin:0 0 24px 0;font-size:15px;line-height:24px;color:#3f3f46;">Use the button below to finish signing in. The link expires in <strong>${minutes} minutes</strong> and works once.</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:8px;background:#18181b;">
<a href="${href}" style="display:inline-block;padding:12px 20px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">Sign in</a>
</td></tr></table>
<p style="margin:24px 0 8px 0;font-size:13px;line-height:20px;color:#71717a;">Or paste this link into your browser:</p>
<p style="margin:0 0 24px 0;font-size:13px;line-height:20px;word-break:break-all;"><a href="${href}" style="color:#2563eb;">${href}</a></p>
</td></tr>
<tr><td style="padding:16px 32px 28px 32px;border-top:1px solid #e4e4e7;">
<p style="margin:0;font-size:12px;line-height:18px;color:#71717a;">You received this because someone asked to sign in to ${host} with this address. If it wasn't you, ignore this email; nothing happens until the link is opened.</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  return { subject, html, text };
}
