/**
 * A small LaTeX reader for board formulas: it turns the subset a tutor board needs (fractions, roots, powers and
 * subscripts, Greek letters, operators, text, functions) into a MathML tree. Browsers draw MathML natively, so no
 * stylesheet or font is needed. A source it cannot read returns null and the caller shows the source as plain text.
 */

export type MathNode =
  | { t: "row"; c: MathNode[] }
  | { t: "mi" | "mn" | "mo" | "mtext"; v: string; normal?: boolean }
  | { t: "frac"; n: MathNode; d: MathNode }
  | { t: "sqrt"; b: MathNode; i?: MathNode }
  | { t: "sup" | "sub"; b: MathNode; s: MathNode }
  | { t: "subsup"; b: MathNode; sub: MathNode; sup: MathNode }
  | { t: "space"; em: number };

const GREEK: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", zeta: "ζ", eta: "η", theta: "θ", vartheta: "ϑ",
  iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", rho: "ρ", sigma: "σ", tau: "τ", upsilon: "υ",
  phi: "φ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω", Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π",
  Sigma: "Σ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
};
const OPS: Record<string, string> = {
  cdot: "·", times: "×", div: "÷", pm: "±", mp: "∓", le: "≤", leq: "≤", ge: "≥", geq: "≥", ne: "≠", neq: "≠", approx: "≈",
  equiv: "≡", sim: "∼", to: "→", rightarrow: "→", Rightarrow: "⇒", leftarrow: "←", implies: "⇒", iff: "⇔", infty: "∞",
  angle: "∠", circ: "∘", degree: "°", perp: "⊥", parallel: "∥", triangle: "△", in: "∈", sum: "∑", prod: "∏", int: "∫",
  partial: "∂", ldots: "…", cdots: "⋯", therefore: "∴", lt: "<", gt: ">",
};
const FUNCS = new Set(["sin", "cos", "tan", "log", "ln", "exp", "min", "max", "lim"]);
const SPACES: Record<string, number> = { ",": 0.17, ":": 0.22, ";": 0.28, quad: 1, qquad: 2, " ": 0.25, "!": 0 };
const OP_CHARS = "+-=<>()[]|,;:!/*'";

class Reader {
  i = 0;
  constructor(private s: string) {}
  peek() {
    return this.s[this.i];
  }
  done() {
    return this.i >= this.s.length;
  }
  skipSpace() {
    while (!this.done() && /\s/.test(this.s[this.i])) this.i++;
  }
  command(): string {
    // After a backslash: a run of letters, or one other character.
    const start = this.i;
    if (/[a-zA-Z]/.test(this.s[this.i] ?? "")) while (/[a-zA-Z]/.test(this.s[this.i] ?? "")) this.i++;
    else this.i++;
    return this.s.slice(start, this.i);
  }
  /** One argument: a braced group or a single token. */
  arg(): MathNode {
    this.skipSpace();
    if (this.peek() === "{") {
      this.i++;
      const row = this.row("}");
      this.i++;
      return row;
    }
    const atom = this.atom();
    if (!atom) throw new Error("missing argument");
    return atom;
  }
  /** Raw text up to the matching brace, for \text{...}. */
  rawGroup(): string {
    this.skipSpace();
    if (this.peek() !== "{") throw new Error("text needs braces");
    let depth = 0;
    const start = this.i + 1;
    for (; this.i < this.s.length; this.i++) {
      if (this.s[this.i] === "{") depth++;
      else if (this.s[this.i] === "}" && --depth === 0) {
        const text = this.s.slice(start, this.i);
        this.i++;
        return text;
      }
    }
    throw new Error("unclosed text");
  }
  atom(): MathNode | null {
    this.skipSpace();
    const ch = this.peek();
    if (ch === undefined || ch === "}") return null;
    if (ch === "{") return this.arg();
    if (ch === "\\") {
      this.i++;
      const name = this.command();
      if (name === "frac" || name === "dfrac" || name === "tfrac") return { t: "frac", n: this.arg(), d: this.arg() };
      if (name === "sqrt") {
        this.skipSpace();
        let index: MathNode | undefined;
        if (this.peek() === "[") {
          this.i++;
          index = this.row("]");
          this.i++;
        }
        return { t: "sqrt", b: this.arg(), i: index };
      }
      if (name === "text" || name === "mathrm" || name === "textrm" || name === "operatorname") return { t: "mtext", v: this.rawGroup() };
      if (name === "left" || name === "right") {
        this.skipSpace();
        const d = this.peek();
        this.i++;
        return d === "." ? { t: "row", c: [] } : { t: "mo", v: d === "\\" ? this.command() : d };
      }
      if (name in SPACES) return { t: "space", em: SPACES[name] };
      if (name in GREEK) return { t: "mi", v: GREEK[name], normal: /^[A-Z]/.test(name) };
      if (name in OPS) return { t: "mo", v: OPS[name] };
      if (FUNCS.has(name)) return { t: "mi", v: name, normal: true };
      if (name === "{" || name === "}" || name === "%" || name === "$") return { t: "mo", v: name };
      throw new Error(`unknown command \\${name}`);
    }
    this.i++;
    if (/[0-9.]/.test(ch)) {
      let v = ch;
      while (/[0-9.]/.test(this.peek() ?? "")) v += this.s[this.i++];
      return { t: "mn", v };
    }
    if (/[a-zA-Z]/.test(ch)) return { t: "mi", v: ch };
    if (ch === "^" || ch === "_") throw new Error("script without a base");
    if (OP_CHARS.includes(ch)) return { t: "mo", v: ch === "-" ? "−" : ch === "*" ? "·" : ch };
    if (ch === "]") return null;
    return { t: "mo", v: ch };
  }
  row(close?: string): MathNode {
    const c: MathNode[] = [];
    for (;;) {
      this.skipSpace();
      if (this.done()) {
        if (close) throw new Error(`missing ${close}`);
        break;
      }
      if (close && this.peek() === close) break;
      if (!close && (this.peek() === "}" || this.peek() === "]")) {
        if (this.peek() === "}") throw new Error("unbalanced }");
      }
      let base = this.atom();
      if (!base) {
        if (this.peek() === "]" && close !== "]") {
          this.i++;
          c.push({ t: "mo", v: "]" });
          continue;
        }
        break;
      }
      // Scripts bind to the atom before them.
      let sub: MathNode | undefined;
      let sup: MathNode | undefined;
      for (;;) {
        this.skipSpace();
        const p = this.peek();
        if (p === "^" && !sup) {
          this.i++;
          sup = this.arg();
        } else if (p === "_" && !sub) {
          this.i++;
          sub = this.arg();
        } else if (p === "'" && !sup) {
          this.i++;
          sup = { t: "mo", v: "′" };
        } else break;
      }
      if (sub && sup) base = { t: "subsup", b: base, sub, sup };
      else if (sup) base = { t: "sup", b: base, s: sup };
      else if (sub) base = { t: "sub", b: base, s: sub };
      c.push(base);
    }
    return c.length === 1 ? c[0] : { t: "row", c };
  }
}

/** Reads LaTeX into a MathML tree, or null when the source does not parse. */
export function parseLatex(src: string): MathNode | null {
  try {
    const r = new Reader(src);
    const node = r.row();
    if (!r.done()) return null;
    return node;
  } catch {
    return null;
  }
}

/** A readable plain text form ("a² + b² = c²"), for screen readers, the context string and the fallback. */
export function mathToText(node: MathNode): string {
  const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  switch (node.t) {
    case "row":
      return node.c.map(mathToText).join("");
    case "mo":
      return /[=+−×·÷±≤≥≈≠→⇒<>]/.test(node.v) ? ` ${node.v} ` : node.v;
    case "mi":
    case "mn":
    case "mtext":
      return node.v;
    case "frac":
      return `(${mathToText(node.n)})/(${mathToText(node.d)})`;
    case "sqrt":
      return `√(${mathToText(node.b)})`;
    case "sup": {
      const s = mathToText(node.s);
      return mathToText(node.b) + (/^\d+$/.test(s) ? [...s].map((d) => SUP[d]).join("") : `^${s}`);
    }
    case "sub":
      return `${mathToText(node.b)}_${mathToText(node.s)}`;
    case "subsup":
      return `${mathToText(node.b)}_${mathToText(node.sub)}^${mathToText(node.sup)}`;
    case "space":
      return " ";
  }
}

/** A formula as plain text: the readable form when it parses, else the source. */
export const latexText = (src: string) => {
  const node = parseLatex(src);
  return node ? mathToText(node).replace(/\s+/g, " ").trim() : src;
};
