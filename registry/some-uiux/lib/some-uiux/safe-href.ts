/**
 * The one allow-list for links that come from data or model output.
 * Web, mail, phone, same-site paths and fragments are followed; anything else (javascript:, data:, protocol-relative //) is dropped.
 */
export function safeHref(href?: string): string | undefined {
  const v = href?.trim();
  return v && /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(v) && !v.startsWith("//") ? v : undefined;
}
