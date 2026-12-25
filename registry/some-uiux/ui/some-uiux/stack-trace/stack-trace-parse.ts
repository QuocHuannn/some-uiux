export interface StackFrame {
  /** The line as printed, trimmed. */
  raw: string;
  /** Function or method name; null for top-level code. */
  fn: string | null;
  file: string | null;
  line: number | null;
  column: number | null;
  /** Library, runtime or framework code (node_modules, node:, site-packages …), folded by default. */
  internal: boolean;
  /** `at async fn`. */
  async?: boolean;
  /** Python only: the source line printed under the frame. */
  code?: string;
}

export interface ParsedStack {
  /** `TypeError`, `ValueError` …; null when the first line has no type. */
  type: string | null;
  /** A code printed with the type, as in Node's `Error [ERR_HTTP_HEADERS_SENT]: …`. */
  code?: string;
  message: string;
  frames: StackFrame[];
  /** Index of the frame where it was thrown: the first app frame (JavaScript), the last one (Python). -1 without frames. */
  origin: number;
  /** "js" (V8, Firefox, Safari) or "python" (a Traceback). */
  flavor: "js" | "python";
}

// Adapted from shadcn-ui/ui (MIT, © 2023 shadcn) apps/v4/examples/radix/stack-trace-frames.tsx @4057453.

const V8_PARENS = /^at\s+(?:(async)\s+)?(.+?)\s+\((.+?)(?::(\d+))?(?::(\d+))?\)$/;
const V8_BARE = /^at\s+(?:(async)\s+)?(.+?)(?::(\d+))?(?::(\d+))?$/;
const GECKO = /^(.*?)@(.+?)(?::(\d+))?(?::(\d+))?$/;
const PY_FRAME = /^File "(.+)", line (\d+)(?:, in (.+))?$/;
const ERROR_HEAD = /^(?:Uncaught\s+(?:\(in promise\)\s+)?)?([A-Za-z_$][\w$.]*(?:Error|Exception|Failure|Warning|Interrupt|Exit)|Error)(?:\s*\[([\w-]+)\])?:\s?([\s\S]*)$/;

/** True for code the reader did not write: dependencies, the runtime, bundler chunks. */
export function isInternalFile(file: string | null): boolean {
  if (!file) return true;
  return /(^|[\\/])node_modules[\\/]|^node:|^internal[\\/]|^native$|^<anonymous>$|webpack-internal:|[\\/]site-packages[\\/]|[\\/]dist-packages[\\/]|[\\/]lib[\\/]python\d|^<frozen /.test(file);
}

const num = (s: string | undefined) => (s === undefined ? null : Number.parseInt(s, 10));

/** One `at …` (V8) or `fn@file:line:col` (Firefox, Safari) line; null when it is neither. */
export function parseFrame(line: string): StackFrame | null {
  const raw = line.trim();
  let m = V8_PARENS.exec(raw);
  if (m) {
    const file = m[3]!;
    return { raw, fn: m[2]!, file, line: num(m[4]), column: num(m[5]), internal: isInternalFile(file), async: !!m[1] || undefined };
  }
  m = V8_BARE.exec(raw);
  if (m) {
    const file = m[2]!;
    return { raw, fn: null, file, line: num(m[3]), column: num(m[4]), internal: isInternalFile(file), async: !!m[1] || undefined };
  }
  m = GECKO.exec(raw);
  if (m && /[/\\:.]/.test(m[2]!)) {
    const file = m[2]!;
    return { raw, fn: m[1] || null, file, line: num(m[3]), column: num(m[4]), internal: isInternalFile(file) };
  }
  return null;
}

function head(text: string): Pick<ParsedStack, "type" | "code" | "message"> {
  const m = ERROR_HEAD.exec(text.trim());
  if (!m) return { type: null, message: text.trim() };
  return { type: m[1]!, code: m[2], message: m[3]!.trim() };
}

/**
 * Parse a stack trace as printed by Node, browsers (V8, Firefox, Safari) or Python. Lines before the first frame are
 * the message (it may span lines); lines that are not frames after that are skipped.
 */
export function parseStack(trace: string): ParsedStack {
  const lines = trace.replace(/\r\n?/g, "\n").split("\n");
  const firstText = lines.findIndex((l) => l.trim() !== "");
  if (firstText >= 0 && /^Traceback \(most recent call last\):/.test(lines[firstText]!.trim())) {
    const frames: StackFrame[] = [];
    let tail: string[] = [];
    for (let i = firstText + 1; i < lines.length; i++) {
      const t = lines[i]!.trim();
      const m = PY_FRAME.exec(t);
      if (m) {
        const file = m[1]!;
        const next = lines[i + 1];
        const code = next !== undefined && /^\s{4,}\S/.test(next) && !PY_FRAME.test(next.trim()) ? next.trim() : undefined;
        if (code !== undefined) i++;
        frames.push({ raw: t, fn: m[3] && m[3] !== "<module>" ? m[3] : null, file, line: num(m[2]), column: null, internal: isInternalFile(file), code });
        tail = [];
      } else if (t !== "" && !/^\^+$|^~+\^*~*$/.test(t)) tail.push(t);
    }
    const { type, code, message } = head(tail.join("\n"));
    let origin = frames.findLastIndex((f) => !f.internal);
    if (origin < 0) origin = frames.length - 1;
    return { type, code, message, frames, origin, flavor: "python" };
  }
  const message: string[] = [];
  const frames: StackFrame[] = [];
  for (const l of lines) {
    const t = l.trim();
    if (t === "") continue;
    // The error line itself never counts as a frame, even when it holds an `@` (an e-mail address in the message).
    const f = frames.length === 0 && message.length === 0 && ERROR_HEAD.test(t) ? null : parseFrame(t);
    if (f && (/^at\s/.test(t) || f.line !== null)) frames.push(f);
    else if (frames.length === 0) message.push(l.trimEnd());
  }
  const { type, code, message: text } = head(message.join("\n"));
  const firstApp = frames.findIndex((f) => !f.internal);
  return { type, code, message: text, frames, origin: frames.length ? (firstApp >= 0 ? firstApp : 0) : -1, flavor: "js" };
}

/** `app/lib/billing.ts:42:31`. */
export const frameLocation = (f: Pick<StackFrame, "file" | "line" | "column">) => `${f.file ?? ""}${f.line !== null ? `:${f.line}` : ""}${f.column !== null ? `:${f.column}` : ""}`;
