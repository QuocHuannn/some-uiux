/** Pure helpers for Prompt Templates: parse a template body, assemble the prompt, estimate tokens. */

export interface PromptTemplate {
  id: string;
  title: string;
  /** Body syntax: {name} required, {name?} optional, {name:a|b|c} one of a list, {name?:a|b}. {{ and }} are literal braces. */
  body: string;
  tag?: string;
  description?: string;
}

export interface FieldSpec {
  name: string;
  optional: boolean;
  options?: string[];
}

export type Segment = { type: "text"; text: string } | { type: "field"; field: FieldSpec };

export type TemplateValues = Record<string, Record<string, string>>;

/** Split a body into text and field segments. */
export function parseBody(body: string): Segment[] {
  const out: Segment[] = [];
  let text = "";
  const flush = () => {
    if (text) out.push({ type: "text", text });
    text = "";
  };
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if ((c === "{" || c === "}") && body[i + 1] === c) {
      text += c;
      i++;
    } else if (c === "{") {
      const end = body.indexOf("}", i + 1);
      const m = end > i ? /^([A-Za-z0-9_-]+)(\?)?(?::([\s\S]*))?$/.exec(body.slice(i + 1, end)) : null;
      if (!m) {
        text += c;
        continue;
      }
      flush();
      const options = m[3] !== undefined ? m[3].split("|").map((o) => o.trim()).filter(Boolean) : undefined;
      out.push({ type: "field", field: { name: m[1], optional: !!m[2], options: options?.length ? options : undefined } });
      i = end;
    } else text += c;
  }
  flush();
  return out;
}

/** The distinct fields of a body, in order of first appearance (a name used twice is one field). */
export function fieldsOf(segments: Segment[]): FieldSpec[] {
  const seen = new Map<string, FieldSpec>();
  for (const s of segments) {
    if (s.type !== "field") continue;
    const prev = seen.get(s.field.name);
    if (!prev) seen.set(s.field.name, { ...s.field });
    else if (!s.field.optional) prev.optional = false;
  }
  return [...seen.values()];
}

/** "release_notes" reads as "release notes". */
export const labelOf = (name: string) => name.replace(/[_-]+/g, " ");

export const isFilled = (v: string | undefined) => !!v && v.trim() !== "";

/** Names of the required fields still empty. */
export function missingOf(fields: FieldSpec[], values: Record<string, string>): string[] {
  return fields.filter((f) => !f.optional && !isFilled(values[f.name])).map((f) => f.name);
}

export function listNames(names: string[]): string {
  const l = names.map(labelOf);
  return l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`;
}

export type Piece = { text: string; kind: "text" | "value" | "blank" };

/**
 * The assembled prompt as pieces: text, filled values and `{name}` for a required field not filled yet. An empty
 * optional field is dropped together with one neighbouring space.
 */
export function assemble(segments: Segment[], values: Record<string, string>): Piece[] {
  const pieces: Piece[] = [];
  const last = () => pieces[pieces.length - 1];
  segments.forEach((s, i) => {
    if (s.type === "text") {
      let t = s.text;
      const prev = segments[i - 1];
      if (prev?.type === "field" && prev.field.optional && !isFilled(values[prev.field.name]) && /\s$/.test(last()?.text ?? " ") && /^\s/.test(t)) t = t.replace(/^\s+/, "");
      if (t) pieces.push({ text: t, kind: "text" });
      return;
    }
    const v = values[s.field.name];
    if (isFilled(v)) pieces.push({ text: v.trim(), kind: "value" });
    else if (s.field.optional) {
      const p = last();
      const next = segments[i + 1];
      const nextText = next?.type === "text" ? next.text : "";
      if (p && p.kind === "text" && !/^\s/.test(nextText) ) p.text = p.text.replace(/\s+$/, "");
    } else pieces.push({ text: `{${s.field.name}}`, kind: "blank" });
  });
  return pieces.filter((p) => p.text !== "");
}

export const pieceText = (pieces: Piece[]) => pieces.map((p) => p.text).join("");

/** About four characters a token, whitespace collapsed. */
export function estimateTokens(text: string): number {
  const t = text.replace(/\s+/g, " ").trim();
  return t ? Math.ceil(t.length / 4) : 0;
}

/** A following run of punctuation that should stay on the field's line. */
export function splitPunct(text: string): [string, string] {
  const m = /^[.,;:!?)\]”’"']+/.exec(text);
  return m ? [m[0], text.slice(m[0].length)] : ["", text];
}
