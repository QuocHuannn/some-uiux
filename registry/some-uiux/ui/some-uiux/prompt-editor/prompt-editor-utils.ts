/** Pure helpers for Prompt Editor: token estimate, variable names, sanitizing. */
import DOMPurify from "dompurify";

/** About four characters a token. */
export const estimateTokens = (text: string) => Math.ceil(text.length / 4);

export type TokenLevel = "ok" | "warn" | "over";

/** Amber from 80% of the limit, red past it. */
export function tokenLevel(tokens: number, limit?: number): TokenLevel {
  if (!limit || limit <= 0) return "ok";
  if (tokens > limit) return "over";
  return tokens >= limit * 0.8 ? "warn" : "ok";
}

export const formatNumber = (n: number) => n.toLocaleString("en-US");

/** The distinct {{names}} used in a text, in order. */
export function variablesIn(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\{\{\s*([A-Za-z_][\w-]*)\s*\}\}/g)) if (!out.includes(m[1])) out.push(m[1]);
  return out;
}

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const ALLOWED_TAGS = ["p", "br", "strong", "b", "em", "i", "s", "del", "code", "pre", "ul", "ol", "li", "blockquote", "h1", "h2", "h3", "h4", "h5", "h6", "hr", "a", "span"];

/**
 * Keeps prose, lists, code, links (http, https, mailto) and the variable chip. No images, styles, iframes or event
 * handlers. With no DOM it returns escaped text.
 */
export function sanitizeHtml(html: string): string {
  if (typeof window === "undefined" || typeof document === "undefined") return escapeHtml(html);
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR: ["href", "data-variable", "class"],
    ALLOWED_URI_REGEXP: /^(?:https?|mailto):/i,
    ALLOW_DATA_ATTR: false,
  });
  // Only the chip keeps a class; a pasted class never reaches the editor.
  const tpl = document.createElement("template");
  tpl.innerHTML = clean;
  tpl.content.querySelectorAll("[class]").forEach((el) => {
    if (el.tagName === "SPAN" && el.hasAttribute("data-variable")) el.setAttribute("class", "su-prompt-var");
    else el.removeAttribute("class");
  });
  tpl.content.querySelectorAll("span").forEach((el) => {
    if (!el.hasAttribute("data-variable")) el.replaceWith(...Array.from(el.childNodes));
  });
  return tpl.innerHTML;
}
