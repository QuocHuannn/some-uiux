import { escapeHtml } from "./util";

/**
 * The sign-in email, in the site's look: a dark dot-ripple banner with the mark, one large violet button, when the link
 * expires, the plain link as a fallback and a short safety note. Table layout with inline styles so it holds up in Gmail,
 * Outlook and Apple Mail; the banner and mark are hosted on the site and every block keeps a solid fallback colour when
 * images are off. Dark-mode clients that honour `prefers-color-scheme` get a matching dark card.
 */
export function magicLinkEmail({ url, site, minutes, support }: { url: string; site: string; minutes: number; support?: string }) {
  const subject = "Your sign-in link for some-uiux";
  const href = escapeHtml(url);
  const origin = escapeHtml(site.replace(/\/+$/, ""));
  const host = escapeHtml(site.replace(/^https?:\/\//, "").replace(/\/+$/, ""));
  const help = support ? escapeHtml(support) : "";
  const text = [
    "Sign in to some-uiux",
    "",
    "Open this link to finish signing in:",
    url,
    "",
    `It expires in ${minutes} minutes and works once.`,
    "Didn't ask for it? Ignore this email: nothing happens until the link is opened.",
    ...(support ? ["", `Questions? Reply to this email or write to ${support}.`] : []),
    "",
    `some-uiux - the open-source UI kit for AI products (${site})`,
  ].join("\n");

  const font = "-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,Helvetica,Arial,sans-serif";
  const mono = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${subject}</title>
<style>
  a { text-decoration: none; }
  @media (max-width: 560px) {
    .su-pad { padding-left: 24px !important; padding-right: 24px !important; }
    .su-h1 { font-size: 24px !important; line-height: 30px !important; }
    .su-btn a { display: block !important; text-align: center !important; }
  }
  @media (prefers-color-scheme: dark) {
    .su-bg { background: #0b0a12 !important; }
    .su-card { background: #15131f !important; border-color: #2a2738 !important; }
    .su-ink { color: #f4f3fa !important; }
    .su-muted { color: #a6a2b8 !important; }
    .su-chip { background: #221f31 !important; color: #cfc8ff !important; border-color: #353049 !important; }
    .su-code { background: #1d1b29 !important; border-color: #2f2b40 !important; }
    .su-rule { border-color: #2a2738 !important; }
    .su-link { color: #b9b0ff !important; }
    .su-strong { color: #d8d4e8 !important; }
  }
</style>
</head>
<body class="su-bg" style="margin:0;padding:0;background:#f5f4fa;-webkit-font-smoothing:antialiased;">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;color:transparent;">One click and you're in. The link expires in ${minutes} minutes.&#8204;&nbsp;&#8204;&nbsp;&#8204;&nbsp;&#8204;&nbsp;&#8204;&nbsp;&#8204;&nbsp;&#8204;&nbsp;&#8204;&nbsp;</div>
<table role="presentation" class="su-bg" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f5f4fa;">
<tr><td align="center" style="padding:40px 16px 48px 16px;">

<table role="presentation" class="su-card" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;background:#ffffff;border:1px solid #e7e5f1;border-radius:20px;border-collapse:separate;overflow:hidden;box-shadow:0 1px 2px rgba(20,16,48,0.04),0 18px 40px -24px rgba(40,30,110,0.28);">

<!-- Banner -->
<tr><td bgcolor="#0e0d16" style="background:#0e0d16 url('${origin}/email/header.jpg') center / cover no-repeat;border-radius:20px 20px 0 0;padding:0;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
  <tr><td class="su-pad" style="padding:26px 36px 0 36px;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
      <td style="vertical-align:middle;"><img src="${origin}/email/logo.png" width="30" height="30" alt="" style="display:block;border:0;border-radius:8px;"></td>
      <td style="vertical-align:middle;padding-left:10px;font-family:${font};font-size:15px;font-weight:600;letter-spacing:-0.01em;color:#ffffff;" translate="no" class="notranslate">some-uiux</td>
    </tr></table>
  </td></tr>
  <tr><td class="su-pad" style="padding:52px 36px 22px 36px;font-family:${mono};font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#c9c0ff;">Sign-in link</td></tr>
  </table>
</td></tr>

<!-- Body -->
<tr><td class="su-pad" style="padding:32px 36px 8px 36px;font-family:${font};">
  <h1 class="su-h1 su-ink" style="margin:0 0 10px 0;font-size:26px;line-height:32px;font-weight:650;letter-spacing:-0.025em;color:#16141f;">One click and you're in</h1>
  <p class="su-muted" style="margin:0 0 26px 0;font-size:15.5px;line-height:25px;color:#55516a;">Press the button to finish signing in to <span translate="no" class="notranslate">some-uiux</span>. Once you're in, copying code on the site just works.</p>

  <table role="presentation" class="su-btn" cellpadding="0" cellspacing="0" border="0" width="100%"><tr><td>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
      <td bgcolor="#5b4be6" style="border-radius:12px;background:#5b4be6;background-image:linear-gradient(180deg,#6e5ef4 0%,#5444dc 100%);box-shadow:0 1px 0 rgba(255,255,255,0.18) inset,0 8px 20px -8px rgba(84,68,220,0.7);">
        <a href="${href}" target="_blank" style="display:inline-block;padding:14px 26px;font-family:${font};font-size:15.5px;font-weight:600;line-height:20px;color:#ffffff;text-decoration:none;border-radius:12px;">Sign in to <span translate="no" class="notranslate">some-uiux</span>&nbsp;&nbsp;&rarr;</a>
      </td>
    </tr></table>
  </td></tr></table>

  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0 0 0;"><tr>
    <td class="su-chip" style="font-family:${font};font-size:12.5px;line-height:18px;color:#4a3fc0;background:#f1effe;border:1px solid #e2defc;border-radius:999px;padding:4px 10px;white-space:nowrap;">&#9201;&nbsp; Expires in ${minutes} minutes</td>
    <td style="width:8px;"></td>
    <td class="su-chip" style="font-family:${font};font-size:12.5px;line-height:18px;color:#4a3fc0;background:#f1effe;border:1px solid #e2defc;border-radius:999px;padding:4px 10px;white-space:nowrap;">Works once</td>
  </tr></table>
</td></tr>

<tr><td class="su-pad" style="padding:26px 36px 4px 36px;font-family:${font};">
  <p class="su-muted" style="margin:0 0 8px 0;font-size:13px;line-height:20px;color:#7a7690;">Button not working? Paste this link into your browser:</p>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    <td class="su-code" style="background:#f7f6fb;border:1px solid #ebe9f3;border-radius:10px;padding:11px 13px;font-family:${mono};font-size:12px;line-height:18px;word-break:break-all;"><a href="${href}" target="_blank" class="su-link" style="color:#5444dc;text-decoration:none;">${href}</a></td>
  </tr></table>
</td></tr>

<tr><td class="su-pad" style="padding:24px 36px 30px 36px;font-family:${font};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    <td class="su-rule" style="border-top:1px solid #efedf6;padding-top:18px;">
      <p class="su-muted" style="margin:0;font-size:13px;line-height:20px;color:#7a7690;"><strong class="su-ink" style="color:#2b2838;font-weight:600;">Didn't ask for this?</strong> Someone typed your address on ${host}. You can ignore this email: nothing happens until the link is opened.</p>
    </td>
  </tr></table>
</td></tr>

</table>

<!-- Footer -->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
<tr><td align="center" style="padding:26px 24px 0 24px;font-family:${font};">
  <p class="su-muted" style="margin:0 0 8px 0;font-size:12.5px;line-height:19px;color:#8a869e;"><strong class="su-strong notranslate" translate="no" style="color:#55516a;font-weight:600;">some-uiux</strong> &middot; the open-source UI kit for AI products</p>
  <p style="margin:0 0 10px 0;font-size:12.5px;line-height:19px;">
    <a href="${origin}/docs/introduction" class="su-link" style="color:#5444dc;text-decoration:none;">Docs</a>
    <span style="color:#c9c6d6;">&nbsp;&middot;&nbsp;</span>
    <a href="https://github.com/QuocHuannn/some-uiux" class="su-link" style="color:#5444dc;text-decoration:none;">GitHub</a>
    <span style="color:#c9c6d6;">&nbsp;&middot;&nbsp;</span>
    <a href="${origin}/sponsor" class="su-link" style="color:#5444dc;text-decoration:none;">Sponsor</a>
  </p>
  ${help ? `<p class="su-muted" style="margin:0;font-size:12px;line-height:18px;color:#a09cb3;">Questions? Just reply, or write to <a href="mailto:${help}" style="color:#7a7690;text-decoration:underline;">${help}</a>.</p>` : ""}
</td></tr>
</table>

</td></tr>
</table>
</body>
</html>`;

  return { subject, html, text };
}
