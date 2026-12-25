/** @registry part-of="approval-prompt" */
/* Reads a shell command and says in plain words what it does. The idea (a readback before approving, with far-reaching paths,
   uploads and pipes into a shell called out) is adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde)
   registry/default/agent-action-approve/analyze.ts @51b9077. Rewritten around a real shell tokenizer, with one rule: only what
   is on a list of known commands and known options is described; everything else is reported as not understood.
   Pure, no React, runs nothing. */

/**
 * "reads" only looks, "changes" alters something, "danger" destroys, sends out, or runs code nobody has seen, "unknown"
 * was not understood. There is no "safe".
 */
export type ShellLevel = "reads" | "changes" | "danger" | "unknown";

export interface ShellStep {
  /** What this part does, in plain words. */
  says: string;
  level: ShellLevel;
  /** Why part of it could not be read, when that is so. */
  unread?: string;
}

export interface ShellReading {
  /** In the order they run. Never empty. */
  steps: ShellStep[];
  /** The worst of the steps: danger, then unknown, then changes, then reads. */
  level: ShellLevel;
  /** False when any part was not understood. Say so next to the approval. */
  complete: boolean;
}

/* ── Tokens ── */

interface Word {
  /** As written. */
  raw: string;
  /** With quotes and escapes resolved. */
  text: string;
  /** The first expansion in it ("$DIR", "$(…)"), whose value the text does not show. */
  dynamic?: string;
  /** Starts with an expansion that may be empty, so what follows would become the whole path. */
  leads?: string;
  /** An unquoted ~ or a $HOME at the start: the home folder. */
  home?: boolean;
  /** Something the tokenizer does not decode ($'…', {a,b} at the start), as a sentence. */
  odd?: string;
  /** A calculation with a name in it ("$((n))", "${a[n]}"). The shell also runs commands written in that name's value. */
  sum?: string;
  /** Commands run to build the word. */
  subs: Token[][];
}

type Redirect = { t: "redir"; v: string; target: Word; body?: string; /** The number in front, when given: 0 is what the command reads. */ fd?: number };
type Token = { t: "word"; w: Word } | { t: "op"; v: string } | Redirect;

class Unreadable extends Error {}

const MAX_LENGTH = 6000;
const MAX_DEPTH = 6;
/** Control, zero-width and direction-changing characters: the text on screen is not the text that runs. */
const HIDDEN = /(?![\t\n])\p{Cc}|\p{Cf}|(?![ \n])\p{Z}|[\u034f\u115f\u1160\u17b4\u17b5\u180b-\u180d\u3164\ufe00-\ufe0f\uffa0]/u;

const NEVER_CLOSED = "A bracket is never closed.";
const OPEN_QUOTE = "A quote is never closed.";
const OPEN_TEXT = "Its inline text is never closed.";
const TOO_DEEP = "It is nested too deeply to follow.";
const ODD_SUM = "It has a calculation this reader does not follow.";
const NAMED_SUM = "A name in a calculation can hold a command, which would run.";

class Lexer {
  i = 0;
  /** Here-documents whose lines have not been reached yet. */
  private pending: { strip: boolean; raw: boolean; token: Redirect }[] = [];
  constructor(
    private src: string,
    private depth = 0,
  ) {
    if (depth > MAX_DEPTH) throw new Unreadable(TOO_DEEP);
  }

  /** Tokens up to the end, or up to the ")" that closes a substitution. */
  run(closing = false): Token[] {
    const { src } = this;
    const out: Token[] = [];
    let open = 0;
    while (this.i < src.length) {
      const c = src[this.i]!;
      const two = src.slice(this.i, this.i + 2);
      if (c === " " || c === "\t") this.i++;
      else if (two === "\\\n") this.i += 2;
      else if (c === "\n") {
        this.i++;
        out.push({ t: "op", v: "\n" });
        this.readBodies();
      } else if (c === "#") {
        const from = this.i;
        while (this.i < src.length && src[this.i] !== "\n") this.i++;
        if (/[;|`>]|&&|\$\(/.test(src.slice(from, this.i))) out.push({ t: "op", v: "#" });
      } else if (two === "<(" || two === ">(") out.push({ t: "word", w: this.word() });
      else if (c === "<" || c === ">" || two === "&>") this.redirect(out);
      else if (/^\d+[<>]/.test(src.slice(this.i, this.i + 8))) {
        const from = this.i;
        while (/\d/.test(src[this.i]!)) this.i++;
        this.redirect(out, Number(src.slice(from, this.i)));
      } else if (two === "&&" || two === "||" || two === "|&" || two === ";;") {
        this.i += 2;
        out.push({ t: "op", v: two });
      } else if (c === ")" && closing && open === 0) {
        this.i++;
        if (this.pending.length) throw new Unreadable(OPEN_TEXT);
        return out;
      } else if (c === "(" || c === ")") {
        open += c === "(" ? 1 : -1;
        if (open < 0) throw new Unreadable("It has a bracket that closes nothing.");
        if (two === "((") throw new Unreadable(ODD_SUM);
        this.i++;
        out.push({ t: "op", v: c });
      } else if (c === ";" || c === "|" || c === "&") {
        this.i++;
        out.push({ t: "op", v: c });
      } else out.push({ t: "word", w: this.word() });
    }
    if (closing || open) throw new Unreadable(NEVER_CLOSED);
    if (this.pending.length) throw new Unreadable(OPEN_TEXT);
    return out;
  }

  private redirect(out: Token[], fd?: number) {
    const v = /^(&>>|&>|<<<|<<-|<<|<>|<&|>>|>\||>&|<|>)/.exec(this.src.slice(this.i, this.i + 3))![0];
    this.i += v.length;
    while (this.src[this.i] === " " || this.src[this.i] === "\t") this.i++;
    if (this.i >= this.src.length || /[\n;|&()]/.test(this.src[this.i]!)) throw new Unreadable("A redirect has nowhere to go.");
    // zsh reads ">! file" as ">| file", other shells write to a file called "!".
    if (this.src[this.i] === "!") throw new Unreadable("Shells do not agree on where this redirect goes.");
    const token: Redirect = { t: "redir", v, target: this.word(), fd };
    if (v.startsWith("<<") && v !== "<<<" && token.target.raw.includes("\n")) throw new Unreadable(OPEN_TEXT);
    if (v === "<<" || v === "<<-") this.pending.push({ strip: v === "<<-", raw: /["'\\]/.test(token.target.raw), token });
    out.push(token);
  }

  /** The lines after a here-document's marker. Unless the marker is quoted, commands inside them run too. */
  private readBodies() {
    for (const { strip, raw, token } of this.pending.splice(0)) {
      const lines: string[] = [];
      for (;;) {
        if (this.i >= this.src.length) throw new Unreadable(OPEN_TEXT);
        const end = this.src.indexOf("\n", this.i);
        const line = this.src.slice(this.i, end < 0 ? undefined : end);
        this.i = end < 0 ? this.src.length : end + 1;
        const bare = strip ? line.replace(/^\t+/, "") : line;
        if (bare === token.target.text) break;
        // The next line is glued to this one first, so the closing marker may be somewhere else than it looks.
        if (!raw && /(^|[^\\])(\\\\)*\\$/.test(line)) throw new Unreadable("Its inline text has a line that runs on into the next.");
        lines.push(bare);
      }
      token.body = lines.join("\n");
      if (raw) continue;
      const read = new Lexer(token.body, this.depth + 1).inlineText();
      token.target.subs.push(...read.subs);
      token.target.sum ??= read.sum;
      // What the command is handed: \$(…) has become $(…) by then.
      token.body = read.text;
    }
  }

  /** The whole source read as the text of a here-document: as if between double quotes, with " an ordinary character. */
  private inlineText(): Word {
    const w: Word = { raw: this.src, text: "", subs: [] };
    while (this.i < this.src.length) this.inQuotes(w, false);
    return w;
  }

  private inQuotes(w: Word, quoted = true) {
    const c = this.src[this.i]!;
    if (c === "\\") {
      const next = this.src[this.i + 1] ?? "";
      if (next !== "\n") w.text += /[$`\\]/.test(next) || (quoted && next === '"') ? next : c + next;
      this.i += 2;
    } else if (c === "$" || c === "`") this.expansion(w, quoted);
    else {
      w.text += c;
      this.i++;
    }
  }

  /** The commands between the current position and the ")" that closes them. */
  private nested(from: number, w: Word) {
    const inner = new Lexer(this.src, this.depth + 1);
    inner.i = from;
    w.subs.push(inner.run(true));
    this.i = inner.i;
  }

  /** $VAR, ${…}, $(…), $((…)), `…`. The reader never guesses a value. */
  private expansion(w: Word, quoted = false) {
    const { src } = this;
    const at = this.i;
    const note = (shown: string) => {
      if (!w.text && !w.dynamic) w.leads = shown;
      w.dynamic ??= shown;
      w.text += src.slice(at, this.i);
    };
    if (src[at] === "`") {
      let end = at + 1;
      while (end < src.length && src[end] !== "`") end += src[end] === "\\" ? 2 : 1;
      if (end >= src.length) throw new Unreadable(OPEN_QUOTE);
      w.subs.push(new Lexer(src.slice(at + 1, end).replace(quoted ? /\\([`\\$"])/g : /\\([`\\$])/g, "$1"), this.depth + 1).run());
      this.i = end + 1;
      return note("`…`");
    }
    if (src.startsWith("$((", at)) {
      const end = src.indexOf("))", at);
      // Only names and numbers with an operator between each: anything else can hold a command, as in $((curl x | sh)).
      if (end < 0 || !/^\s*\w+(\s*(\*\*|<<|>>|[<>=!]=|&&|\|\||[-+*/%<>])\s*\w+)*\s*$/.test(src.slice(at + 3, end))) throw new Unreadable(ODD_SUM);
      this.i = end + 2;
      const shown = src.slice(at, this.i);
      if (/\b[A-Za-z_]/.test(shown)) w.sum ??= shown;
      return note(shown);
    }
    if (src.startsWith("$[", at)) throw new Unreadable(ODD_SUM);
    if (src.startsWith("$(", at)) {
      this.nested(at + 2, w);
      return note("$(…)");
    }
    const m = /^\$(?:\{[#!]?[\w@*?#-]+(?:\[[\w@*]+\])?[^{}$`"'\\]*\}|\d|\w+|[@*#?$!-])/.exec(src.slice(at));
    if (!m) {
      if (src[at + 1] === "{") throw new Unreadable("It has a ${…} this reader does not follow.");
      // A lone $ is itself.
      w.text += "$";
      this.i++;
      return;
    }
    this.i = at + m[0].length;
    if ((m[0] === "$HOME" || m[0] === "${HOME}") && !w.text && !w.dynamic) {
      w.home = true;
      w.text = "~";
      return;
    }
    // ${x@P} runs the commands inside the value, wherever it stands.
    if (/^\$\{!|@[A-Za-z]\}$/.test(m[0])) throw new Unreadable(`${m[0]} is worked out in a way this reader does not follow.`);
    // ${a[n]} and ${x:n} work n out as a calculation.
    if (/\[(?!([@*]|\d+)\])/.test(m[0]) || /^\$\{[#!]?[\w@*?#-]+(\[[^\]]*\])?:(?![-=?+])[^}]*[A-Za-z_]/.test(m[0])) w.sum ??= m[0];
    note(m[0]);
  }

  private word(): Word {
    const { src } = this;
    const start = this.i;
    const w: Word = { raw: "", text: "", subs: [] };
    if (/^~(?![^/\s;|&<>()])/.test(src.slice(start, start + 2))) w.home = true;
    while (this.i < src.length) {
      const c = src[this.i]!;
      if ((c === "<" || c === ">") && src[this.i + 1] === "(" && this.i === start) {
        this.nested(start + 2, w);
        w.dynamic = w.leads = `${c}(…)`;
        w.text = w.dynamic;
      } else if (/[\s;|&<>()]/.test(c)) break;
      else if (c === "\\") {
        const next = src[this.i + 1];
        if (next === undefined) throw new Unreadable("It ends in the middle.");
        if (next !== "\n") w.text += next;
        this.i += 2;
      } else if (c === "'") {
        const end = src.indexOf("'", this.i + 1);
        if (end < 0) throw new Unreadable(OPEN_QUOTE);
        w.text += src.slice(this.i + 1, end);
        this.i = end + 1;
      } else if (c === '"') {
        this.i++;
        while (this.i < src.length && src[this.i] !== '"') this.inQuotes(w);
        if (this.i >= src.length) throw new Unreadable(OPEN_QUOTE);
        this.i++;
      } else if (c === "$" && (src[this.i + 1] === "'" || src[this.i + 1] === '"')) throw new Unreadable("It has text written in codes ($'…').");
      else if (c === "$" || c === "`") this.expansion(w);
      else {
        // {a,b} and {1..9} become several words; at the start those can be options, or a whole command.
        if (c === "{" && (!w.text || w.text.startsWith("-")) && /^\{[^\s}]/.test(src.slice(this.i, this.i + 2))) w.odd ??= "It has {…,…}, which turns into several words.";
        w.text += c;
        this.i++;
      }
    }
    w.raw = src.slice(start, this.i);
    if (this.pending.length && w.raw.includes("\n")) throw new Unreadable("Its inline text starts in the middle of a word.");
    return w;
  }
}

/* ── Words for paths ── */

const SECRET =
  /(^|\/)(\.env(\.[\w.-]+)?|\.envrc|id_(rsa|dsa|ecdsa|ed25519)|\.npmrc|\.pypirc|\.netrc|\.pgpass|\.git-credentials|\.htpasswd|credentials(\.json)?|secrets?(\.\w+)?|shadow|[\w.-]+\.(pem|key|p12|pfx|keystore|kdbx))$|(^|\/)\.(ssh|aws|gnupg|kube|docker)(\/|$)/i;
/** Files that decide what runs, or who gets in, later: a write here outlives the command. */
const TAKES_HOLD =
  /(^|\/)\.(bash|zsh|zprofile|zlog(in|out)|profile|xprofile|xinitrc|xsession|pam_environment|login|kshrc|cshrc|tcshrc|gitconfig|ssh|vimrc|inputrc|envrc)[\w./-]*$|(^|\/)\.config\/(fish|git|nvim|environment\.d)(\/|$)|(^|\/)\.git\/(hooks|config)|(^|\/)(cron[\w.]*|LaunchAgents|LaunchDaemons|systemd|autostart)(\/|$)|authorized_keys|sudoers/i;
// A Mac's disk does not tell /ETC from /etc. A path that climbs out of the home folder can end anywhere.
const SYSTEM = /^\/(etc|bin|sbin|lib|lib64|usr|boot|dev|proc|sys|System|Library|Applications|private|opt|root|var)(\/|$)|^\/[^/]*[*?[{]|^~.*\/\.\.(\/|$)/i;
const HOME_FOLDER = /^(~|\/(home|Users)\/[^/]+)$/;
/** Names a pattern such as .env* or .{zshrc,x} is tried on. */
const TELLING = [".env", ".env.local", ".npmrc", ".netrc", ".pgpass", ".pypirc", ".ssh", ".aws", ".bashrc", ".bash_profile", ".zshrc", ".zprofile", ".profile", ".gitconfig", "id_rsa", "id_ed25519", "authorized_keys"];

/** `kind` matches the path, or something its pattern can stand for. A pattern that starts with * is left alone: it says too little. */
function hits(kind: RegExp, path: string): boolean {
  if (kind.test(path)) return true;
  if (!/[*?[{]/.test(path)) return false;
  if (kind.test(path.replace(/[*?]+/g, "x"))) return true;
  return path.split("/").some((part) => {
    if (!/^[^*?[{]+[*?[{]/.test(part)) return false;
    const pattern = part.replace(/\{[^{}]*\}|[*]+/g, "*").replace(/\[[^\]]*\]/g, "?").replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*+/g, ".*").replace(/\?/g, ".");
    const like = new RegExp(`^${pattern}$`, "i");
    return TELLING.some((name) => kind.test(name) && like.test(name));
  });
}
const PIPES = /^\/dev\/(null|stdout|stderr|stdin|tty|fd\/\d)$/;

/** Where a command runs. */
interface Here {
  /** The folder in words, for the reader. */
  cwd?: string;
  /** The folder an earlier cd went to, as a path. */
  folder?: string;
}

interface Place {
  words: string;
  /** It reaches further than a file or a folder of the project. */
  wide: boolean;
}

/** Without "." and "..", as far as the text allows: /tmp/../etc is /etc. */
function straighten(path: string): string {
  const out: string[] = [];
  for (const part of path.split("/")) {
    if (part === "" || part === ".") continue;
    if (part !== "..") out.push(part);
    else if (out.length && out.at(-1) !== ".." && out.at(-1) !== "~") out.pop();
    else if (!path.startsWith("/")) out.push(part);
  }
  return (path.startsWith("/") ? "/" : "") + out.join("/");
}

/** The path of a word from where the command runs, for telling what kind of file it is. */
function full(w: Word, { folder }: Here): string {
  return straighten(folder && !w.leads && !/^[/~]/.test(w.text) ? `${folder}/${w.text}` : w.text);
}

/** What a path argument really points at. */
function place(w: Word, here: Here): Place {
  const { cwd } = here;
  if (w.leads) {
    const rest = w.text.slice(w.text.indexOf(w.leads) + w.leads.length).replace(/^\(…\)/, "");
    if (/^\/+(\.?\*)?$/.test(rest)) return { words: `everything in ${w.leads}, or the whole disk if ${w.leads} is empty`, wide: true };
    if (!rest) return { words: `whatever ${w.leads} names`, wide: true };
    return { words: `${w.raw} (if ${w.leads} is empty, that is ${rest === "*" ? "everything in the current folder" : rest})`, wide: true };
  }
  if (w.dynamic) return { words: `${w.raw} (${w.dynamic} is not shown here)`, wide: true };
  const all = /(^|\/)\.?\*+$/.test(w.text);
  const p = straighten(w.text.replace(/(^|\/)\.?\*+$/, "$1"));
  const target = full(w, here);
  if (p === "/") return { words: "the whole disk (/)", wide: true };
  if (w.home && p === "~") return { words: "your whole home folder", wide: true };
  if (/^\/(home|Users)(\/[^/]+)?$/.test(p)) return { words: `a whole home folder (${p})`, wide: true };
  if (/^\.\.(\/\.\.)*$/.test(p)) return { words: `the folder above this one (${p}), with everything in it`, wide: true };
  if (!p) return { words: `everything in ${cwd ?? "the current folder"}`, wide: true };
  const inside = cwd && !/^[/~]/.test(p) ? `${p} in ${cwd}` : p;
  return { words: all ? `everything in ${inside}` : inside, wide: SYSTEM.test(target) || target.startsWith("..") };
}

/** What it means for files to land at `to`: whether they decide what runs later, and whether the place is more than the project. */
function landing(to: Word, here: Here, from: Word[] = []) {
  const path = full(to, here);
  // Copied into the home folder, a .bashrc is the .bashrc.
  const holds = hits(TAKES_HOLD, path) || (HOME_FOLDER.test(path) && from.some((w) => hits(TAKES_HOLD, w.text)));
  return { holds, far: holds || !!to.dynamic || SYSTEM.test(path) };
}

function listed(items: string[]) {
  const shown = items.length > 4 ? [...items.slice(0, 3), `${items.length - 3} more`] : items;
  return shown.length < 2 ? (shown[0] ?? "") : `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}`;
}
const quoted = (s: string) => (s.length > 60 ? `“${s.slice(0, 57)}…”` : `“${s}”`);
/** "Deletes x" after a lead-in: "deletes x". */
const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0]!.toLowerCase() + s.slice(1) : s);

/* ── Commands ── */

/** The options a command is known with. Anything else is reported, never skipped: `sort -o` or `rg --pre` do more than look. */
interface Known {
  /** Single letters; a "0" among them stands for any number (-5). */
  plain?: string;
  long?: string[];
  /** The ones that take the next word as their value. */
  value?: string;
  longValue?: string[];
}

interface Parsed {
  /** Every option given, one per letter for -abc. */
  flags: Set<string>;
  values: Map<string, Word[]>;
  rest: Word[];
  /** An option that is not on the list. */
  stray?: string;
}

/** Splits options from the rest; `stopAtFirst` for commands that carry another one. */
function parseArgs(args: Word[], known: Known, stopAtFirst = false): Parsed {
  const out: Parsed = { flags: new Set(), values: new Map(), rest: [] };
  const keep = (name: string, w: Word | undefined) => (w ? out.values.set(name, [...(out.values.get(name) ?? []), w]) : (out.stray ??= name));
  for (let i = 0; i < args.length; i++) {
    const w = args[i]!;
    const a = w.text;
    if (a === "--") {
      out.rest.push(...args.slice(i + 1));
      break;
    }
    if (a.startsWith("--")) {
      const eq = a.indexOf("=");
      const name = eq < 0 ? a : a.slice(0, eq);
      out.flags.add(name);
      if (known.longValue?.includes(name)) keep(name, eq < 0 ? args[++i] : { ...w, text: a.slice(eq + 1) });
      else if (eq >= 0 || !known.long?.includes(name)) out.stray ??= name;
    } else if (a.startsWith("-") && a.length > 1) {
      for (let j = 1; j < a.length; j++) {
        const letter = a[j]!;
        const f = `-${letter}`;
        out.flags.add(f);
        if (known.value?.includes(letter)) {
          keep(f, j + 1 < a.length ? { ...w, text: a.slice(j + 1) } : args[++i]);
          break;
        }
        if (!known.plain?.includes(/\d/.test(letter) ? "0" : letter)) out.stray ??= f;
      }
    } else {
      if (stopAtFirst) {
        out.rest.push(...args.slice(i));
        break;
      }
      out.rest.push(w);
    }
  }
  return out;
}
const has = (p: Parsed, ...names: string[]) => names.some((n) => p.flags.has(n));
const valuesOf = (p: Parsed, ...names: string[]) => names.flatMap((n) => p.values.get(n) ?? []);

interface Ctx extends Here {
  /** The command reads what the one before it prints. */
  piped: boolean;
  /** It reads a file, given with <. */
  fed?: boolean;
  /** Text given with << or <<<. */
  input?: string;
  /** What the command is handed besides its own words, by xargs or find. */
  items?: string;
  depth: number;
}

type Handler = (args: Word[], ctx: Ctx, reader: Reader) => ShellStep | ShellStep[];

const strange = (option: string) => `The option ${option} is not one this reader knows.`;
const withStray = (step: ShellStep, p: Parsed): ShellStep => (p.stray ? { ...step, unread: step.unread ?? strange(p.stray) } : step);

/** The files a command works on, or where its input comes from. */
function files(p: Parsed, ctx: Ctx, from = 0) {
  const names = p.rest.slice(from).map((w) => place(w, ctx).words);
  if (names.length) return listed(names);
  return ctx.items ?? (ctx.input !== undefined ? "the text written in the command" : ctx.piped ? "what the step before prints" : "its input");
}

/** A step that shows files, raised when one of them usually holds a secret. */
const looks = (step: ShellStep, words: Word[], ctx: Ctx): ShellStep => {
  const secret = words.find((w) => hits(SECRET, full(w, ctx)));
  return secret ? { ...step, says: `${step.says}. ${secret.text} usually holds passwords or keys`, level: "danger" } : step;
};

/** A command that only looks. With `sought`, its first word is what it looks for, not a file, unless -e gave that. */
const reads =
  (says: (p: Parsed, ctx: Ctx) => string, known: Known, sought = false): Handler =>
  (args, ctx) => {
    const p = parseArgs(args, known);
    const shown = [...p.rest.slice(sought && !p.values.has("-e") ? 1 : 0), ...valuesOf(p, "--include", "--glob", "-g")];
    return withStray(looks({ says: says(p, ctx), level: "reads" }, shown, ctx), p);
  };

const always =
  (says: string, level: ShellLevel): Handler =>
  () => ({ says, level });

/** A redirect, a tee or a saved download: what a write to that file means. */
function writes(target: Word, append: boolean, here: Here): ShellStep {
  const { words, wide } = place(target, here);
  const path = full(target, here);
  if (/^\/dev\/(tcp|udp)\//.test(path)) return { says: `Opens a network connection to ${path.split("/")[3] || "another computer"}`, level: "danger" };
  if (/^\/dev\/(r?disk|sd|hd|nvme|vd|mapper|mmcblk)/.test(path)) return { says: `Writes straight over the disk ${path}`, level: "danger" };
  const verb = append ? "Adds to the end of" : "Replaces everything in";
  if (hits(TAKES_HOLD, path)) return { says: `${verb} ${words}, which decides what runs or who gets in later`, level: "danger" };
  return { says: `${verb} ${words}`, level: wide ? "danger" : "changes" };
}

const RUNS_SHELL = ["sh", "bash", "zsh", "dash", "ksh", "fish"];
const RUNS_CODE: Record<string, string> = { python: "Python", python2: "Python", python3: "Python", node: "JavaScript", nodejs: "JavaScript", deno: "JavaScript", bun: "JavaScript", ruby: "Ruby", perl: "Perl", php: "PHP", osascript: "AppleScript", lua: "Lua", Rscript: "R" };
const UNSEEN = "What that code does is not visible here.";

const shell: Handler = (args, ctx, reader) => {
  const first = args.findIndex((w) => !w.text.startsWith("-"));
  const options = first < 0 ? args : args.slice(0, first);
  const stray = options.find((w) => !/^(-[lixecus]+|--)$/.test(w.text));
  const unread = stray && strange(stray.text);
  if (options.some((w) => /^-[a-z]*c/.test(w.text))) {
    const code = args[first];
    if (!code) return { says: "Starts a shell with nothing to run", level: "unknown", unread: "The command to run is missing." };
    const steps = reader.inner(code.text, ctx);
    if (code.dynamic) steps.push({ says: `Part of that command comes from ${code.dynamic}`, level: "danger", unread: "Whatever it holds is run as a command too." });
    if (unread || code.odd) steps.push({ says: "Runs that through a shell started in an unusual way", level: "unknown", unread: unread ?? code.odd });
    return steps;
  }
  const script = options.some((w) => /^-[a-z]*s/.test(w.text)) ? undefined : args[first];
  if (script?.dynamic) return { says: `Runs whatever ${script.dynamic} gives, as commands`, level: "danger", unread: "Nobody has read those commands." };
  if (script) return { says: `Runs the script ${script.raw}`, level: "unknown", unread: unread ?? "What the script does is not visible here." };
  if (ctx.input !== undefined) return reader.inner(ctx.input, { ...ctx, input: undefined });
  if (ctx.piped) return { says: "Runs whatever the step before prints, as commands", level: "danger", unread: "Nobody has read those commands." };
  return { says: "Opens a shell", level: "unknown", unread: unread ?? "What is typed into it is not visible here." };
};

const runsCode =
  (name: string): Handler =>
  (args, ctx) => {
    if (args.length === 1 && /^(--version|-V|-v)$/.test(args[0]!.text)) return { says: `Shows the version of ${name}`, level: "reads" };
    const code = `${RUNS_CODE[name]} code`;
    if (ctx.input !== undefined || args.some((w) => /^(-[a-z]*[cepr]|--eval|--print|eval)$/i.test(w.text))) return { says: `Runs ${code} written in the command`, level: "danger", unread: "This reader does not read that code. Read it yourself." };
    const script = args.find((w) => !w.text.startsWith("-"));
    if (script) return { says: `Runs ${script.raw} with ${name}`, level: script.dynamic ? "danger" : "unknown", unread: UNSEEN };
    return ctx.piped ? { says: `Runs whatever the step before prints, as ${code}`, level: "danger", unread: "Nobody has read that code." } : { says: `Opens ${name}`, level: "unknown", unread: UNSEEN };
  };

const rm: Handler = (args, ctx) => {
  const p = parseArgs(args, { plain: "rRfivdIPx", long: ["--recursive", "--force", "--verbose", "--dir", "--one-file-system", "--no-preserve-root", "--preserve-root", "--interactive"] });
  const what = p.rest.length ? listed(p.rest.map((w) => place(w, ctx).words)) : (ctx.items ?? "nothing it names");
  const inside = has(p, "-r", "-R", "--recursive") && p.rest.length && !/everything|whole/.test(what) ? " and everything inside" : "";
  return withStray({ says: `Deletes ${what}${inside}${has(p, "-f", "--force") ? ", without asking" : ""}. It does not go to the trash`, level: "danger" }, p);
};

const GIT_LOOK: Known = {
  plain: "p0uswbMi",
  value: "nGSL",
  long: ["--oneline", "--graph", "--all", "--stat", "--decorate", "--name-only", "--name-status", "--cached", "--staged", "--no-color", "--color", "--reverse", "--merges", "--no-merges", "--follow", "--short", "--porcelain", "--branch", "--patch", "--shortstat", "--numstat", "--summary", "--no-patch", "--word-diff", "--check"],
  longValue: ["--since", "--until", "--after", "--before", "--author", "--grep", "--format", "--pretty", "--max-count", "--date", "--diff-filter", "--unified"],
};
const GIT_LOOKS: Record<string, string> = { status: "Shows which files changed", log: "Shows the commit history", shortlog: "Shows the commit history", diff: "Shows what changed", show: "Shows a commit", blame: "Shows who last changed each line" };

const git: Handler = (args, ctx) => {
  let i = 0;
  let where = "";
  for (; args[i]?.text.startsWith("-"); i++) {
    const a = args[i]!.text;
    if (a === "-C" && args[i + 1]) where = ` in ${args[++i]!.raw}`;
    else if (a !== "--no-pager" && a !== "--version" && a !== "-P") return { says: "Runs git with changed settings", level: "unknown", unread: `${a} can make git run other programs.` };
  }
  const sub = args[i]?.text ?? "";
  const rest = args.slice(i + 1);
  // ext::… names a program for git to run instead of a repository.
  const helper = rest.find((w) => w.text.includes("::"));
  if (helper) return { says: `Runs git ${sub} through the program named in ${helper.raw}`, level: "danger", unread: "That program can do anything." };
  const said = (level: ShellLevel, says: string, p: Parsed) => withStray({ says: says + where, level }, p);
  const names = (p: Parsed, from = 0) => listed(p.rest.slice(from).map((w) => (w.text === "." ? "every file here" : w.raw)));

  if (Object.hasOwn(GIT_LOOKS, sub)) {
    const p = parseArgs(rest, GIT_LOOK);
    // HEAD:.env is the file .env as it was there.
    return withStray(looks({ says: GIT_LOOKS[sub]! + where, level: "reads" }, sub === "status" ? [] : p.rest.map((w) => ({ ...w, text: w.text.replace(/^[^:]*:/, "") })), ctx), p);
  }
  switch (sub) {
    case "rev-parse":
    case "ls-files":
    case "describe":
      return said("reads", "Looks something up in the repository", parseArgs(rest, { long: ["--short", "--abbrev-ref", "--show-toplevel", "--tags", "--always", "--others", "--exclude-standard", "--verify", "--git-dir"] }));
    case "add": {
      const p = parseArgs(rest, { plain: "Auvn", long: ["--all", "--update", "--verbose", "--dry-run"] });
      return said("changes", `Stages ${p.rest.length && p.rest[0]!.text !== "." ? names(p) : "every change"} for the next commit`, p);
    }
    case "commit": {
      const p = parseArgs(rest, { plain: "aqvs", value: "m", long: ["--all", "--quiet", "--amend", "--no-edit", "--no-verify", "--allow-empty", "--signoff"], longValue: ["--message"] });
      const message = valuesOf(p, "-m", "--message")[0];
      return said("changes", `${has(p, "--amend") ? "Rewrites the last commit" : "Records a commit"}${message ? ` with the message ${quoted(message.text)}` : ""}${has(p, "--no-verify") ? ", skipping the checks" : ""}`, p);
    }
    case "push": {
      const p = parseArgs(rest, { plain: "ufdqnv", long: ["--force", "--force-with-lease", "--delete", "--mirror", "--all", "--tags", "--set-upstream", "--quiet", "--dry-run", "--no-verify", "--follow-tags", "--prune"] });
      const refs = p.rest.slice(1);
      const to = p.rest.length ? names(p) : "the usual remote";
      if (has(p, "-d", "--delete") || refs.some((r) => r.text.startsWith(":"))) return said("danger", `Deletes a branch or tag for everyone (${to})`, p);
      if (has(p, "--mirror", "--prune")) return said("danger", `Makes ${to} match this copy, deleting whatever is only there`, p);
      if (has(p, "-f", "--force", "--force-with-lease") || refs.some((r) => r.text.startsWith("+"))) return said("danger", `Overwrites the history on ${to}. Commits other people pushed can be lost`, p);
      return said("changes", `Sends commits to ${to}`, p);
    }
    case "fetch": {
      const p = parseArgs(rest, { plain: "pqta", long: ["--all", "--prune", "--tags", "--quiet"], longValue: ["--depth"] });
      const moved = p.rest.slice(1).filter((w) => /.:./.test(w.text));
      if (moved.length) return said(moved.some((w) => w.text.startsWith("+")) ? "danger" : "changes", `Downloads new commits and moves branches of yours to them (${listed(moved.map((w) => w.raw))})`, p);
      return said("changes", "Downloads new commits without touching your files", p);
    }
    case "pull":
      return said("changes", "Downloads new commits and merges them into your files", parseArgs(rest, { plain: "rq", long: ["--rebase", "--ff-only", "--no-rebase", "--quiet", "--autostash"] }));
    case "clone": {
      const p = parseArgs(rest, { plain: "q", value: "b", long: ["--quiet", "--single-branch"], longValue: ["--depth", "--branch"] });
      const into = p.rest[1];
      const { holds, far } = into ? landing(into, ctx) : { holds: false, far: false };
      return said(far ? "danger" : "changes", `Downloads the repository ${names({ ...p, rest: p.rest.slice(0, 1) })}${into ? ` into ${place(into, ctx).words}` : ""}${holds ? HOLDS : ""}`, p);
    }
    case "switch": {
      const p = parseArgs(rest, { plain: "cCfq", long: ["--create", "--detach", "--discard-changes", "--force"] });
      if (has(p, "-C", "-f", "--discard-changes", "--force")) return said("danger", `Switches to ${names(p)} and throws away what is in the way: uncommitted changes, or a branch of that name`, p);
      return said("changes", `${has(p, "-c", "--create") ? "Starts" : "Switches to"} the branch ${names(p)}`, p);
    }
    case "checkout": {
      const p = parseArgs(rest, { plain: "bq", long: ["--quiet", "--detach", "--track"] });
      if (has(p, "-b")) return said("changes", `Starts the branch ${names(p)}`, p);
      return said("danger", `Switches to ${names(p) || "another state"}. If that names files, their uncommitted changes are lost`, p);
    }
    case "restore": {
      const p = parseArgs(rest, { plain: "SWq", value: "s", long: ["--staged", "--worktree"], longValue: ["--source"] });
      if (has(p, "--staged", "-S") && !has(p, "--worktree", "-W")) return said("changes", `Takes ${names(p)} out of the next commit`, p);
      return said("danger", `Throws away uncommitted changes to ${names(p) || "files"}`, p);
    }
    case "reset": {
      const p = parseArgs(rest, { plain: "q", long: ["--hard", "--soft", "--mixed", "--quiet"] });
      if (has(p, "--hard")) return said("danger", `Throws away every uncommitted change${p.rest.length ? ` and moves the branch to ${names(p)}` : ""}`, p);
      return said("changes", `Moves the branch or unstages files${p.rest.length ? ` (${names(p)})` : ""}, keeping your files`, p);
    }
    case "clean": {
      const p = parseArgs(rest, { plain: "fdxXnq", long: ["--force", "--dry-run"] });
      if (has(p, "-n", "--dry-run")) return said("reads", "Lists the untracked files a clean would delete", p);
      return said("danger", `Deletes every file git does not track${has(p, "-x", "-X") ? ", ignored ones such as .env included" : ""}`, p);
    }
    case "branch": {
      const p = parseArgs(rest, { plain: "avrdDmMfq", long: ["--list", "--all", "--show-current", "--delete", "--force", "--merged", "--no-merged"] });
      if (has(p, "-d", "-D", "--delete")) return said("danger", `Deletes the branch ${names(p)}`, p);
      if (has(p, "-m", "-M", "-f", "--force")) return said("danger", "Renames or moves a branch", p);
      return p.rest.length && !has(p, "--list") ? said("changes", `Creates the branch ${names(p)}`, p) : said("reads", "Lists branches", p);
    }
    case "stash": {
      const action = rest[0]?.text ?? "push";
      const p = parseArgs(rest, { plain: "ua", value: "m", long: ["--include-untracked"], longValue: ["--message"] });
      if (action === "list" || action === "show") return said("reads", "Shows stashed changes", p);
      if (action === "drop" || action === "clear") return said("danger", "Deletes stashed changes for good", p);
      if (action === "pop" || action === "apply") return said("changes", "Brings stashed changes back", p);
      if (action === "push" || action.startsWith("-")) return said("changes", "Sets your uncommitted changes aside", p);
      break;
    }
    case "merge":
    case "rebase":
    case "cherry-pick":
    case "revert": {
      const p = parseArgs(rest, { long: ["--abort", "--continue", "--no-ff", "--ff-only", "--no-edit", "--squash", "--no-commit"] });
      return said("changes", `Runs a ${sub} on this branch${p.rest.length ? ` with ${names(p)}` : ""}`, p);
    }
  }
  return { says: `Runs git ${sub || "with no command"}`, level: "unknown", unread: sub ? `This reader does not know git ${sub}.` : "There is no git command to read." };
};

const CURL: Known = {
  plain: "sSLfkIvig#O0",
  value: "oHAXdFTubmewx",
  long: ["--silent", "--show-error", "--location", "--fail", "--fail-with-body", "--insecure", "--head", "--verbose", "--include", "--compressed", "--remote-name", "--http1.1", "--http2", "--no-progress-meter"],
  longValue: ["--output", "--header", "--user-agent", "--request", "--data", "--data-raw", "--data-binary", "--data-urlencode", "--data-ascii", "--json", "--form", "--upload-file", "--user", "--cookie", "--max-time", "--connect-timeout", "--retry", "--url", "--proxy", "--referer", "--write-out"],
};
const WGET: Known = {
  plain: "qcNv",
  value: "OPTt",
  long: ["--quiet", "--continue", "--no-verbose", "--no-check-certificate", "--show-progress"],
  longValue: ["--output-document", "--directory-prefix", "--post-data", "--post-file", "--body-data", "--body-file", "--method", "--header", "--timeout", "--tries", "--user", "--password"],
};

const hostOf = (url: string) => /^(?:[a-z][\w+.-]*:\/\/)?(?:[^/?#\s]*@)?(\[[^\]]+\]|[^/:?#\s]+)/i.exec(url)?.[1];

const fetches =
  (known: Known): Handler =>
  (args, ctx) => {
    const curl = known === CURL;
    const p = parseArgs(args, known);
    const urls = [...p.rest, ...valuesOf(p, "--url")];
    const names = urls.map((w) => (w.leads ? `an address held in ${w.leads}` : (hostOf(w.text) ?? w.raw)));
    const host = listed([...new Set(names)]) || (ctx.items ? `the addresses in ${ctx.items}` : "no address it names");
    const out: ShellStep[] = [];
    // A header can be a file as well: every line of it is sent.
    const headerFiles = valuesOf(p, ...(curl ? ["-H", "--header"] : [])).flatMap((h) => (h.text.startsWith("@") ? [h.text.slice(1)] : []));
    const typed = valuesOf(p, "-d", "-F", "--data", "--data-raw", "--data-binary", "--data-urlencode", "--data-ascii", "--json", "--form", "--post-data", "--body-data").map((b) => {
      const file = /(?:^|=)[@<]([^;]+)/.exec(b.text)?.[1];
      return file ?? { text: b.dynamic ? `text that includes ${b.dynamic}` : `the text ${quoted(b.text)}` };
    });
    const whole = valuesOf(p, ...(curl ? ["-T", "--upload-file"] : ["--post-file", "--body-file"])).map((b) => b.text);
    const bodies = [...typed, ...whole, ...headerFiles].map((b) => (typeof b !== "string" ? b.text : b === "-" ? "what the step before prints" : `the file ${b}${SECRET.test(b) ? ", which usually holds passwords or keys," : ""}`));
    if (valuesOf(p, "-w", "--write-out").some((w) => /%output|^@/.test(w.text))) p.stray ??= "--write-out with a file";
    const method = valuesOf(p, "-X", "--request", "--method").at(-1)?.text.toUpperCase();
    const insecure = has(p, "-k", "--insecure", "--no-check-certificate") ? ", without checking it is really that site" : "";
    if (bodies.length) out.push({ says: `Sends ${listed(bodies)} to ${host}${insecure}`, level: "danger" });
    else if (method === "DELETE") out.push({ says: `Asks ${host} to delete something${insecure}`, level: "danger" });
    else if (method && method !== "GET" && method !== "HEAD") out.push({ says: `Sends a request that can change something on ${host} (${method})${insecure}`, level: "danger" });
    else out.push({ says: `Downloads from ${host}${insecure}`, level: insecure ? "danger" : "changes" });
    const sent = urls.find((w) => w.dynamic && !w.leads);
    if (sent) out.push({ says: `The address includes ${sent.dynamic}, so that value is sent to ${host}`, level: "danger" });
    if (/[^\x20-\x7e]/.test(names.join(""))) out.push({ says: "The site's name uses letters that can pass for others", level: "danger" });
    const headers = valuesOf(p, "-H", "--header", "-A", "--user-agent", "-e", "--referer");
    if (has(p, "-u", "-b", "--user", "--cookie", "--password") || headers.some((h) => h.dynamic || /authorization|cookie|token|key/i.test(h.text))) out.push({ says: `Gives ${host} a key, a password or a value of yours`, level: "danger" });
    if (has(p, "-x", "--proxy")) out.push({ says: "Goes through another computer, which can see it", level: "danger" });
    // curl takes one for every address.
    const saves = valuesOf(p, ...(curl ? ["-o", "--output"] : ["-O", "--output-document"]));
    for (const save of saves) if (save.text !== "-" && !PIPES.test(save.text)) out.push(writes(save, false, ctx));
    if (curl ? has(p, "-O", "--remote-name") : !saves.length) {
      const into: Word = valuesOf(p, "-P", "--directory-prefix").at(-1) ?? { raw: ".", text: ".", subs: [] };
      const { holds, far } = landing(into, ctx);
      out.push({ says: `Saves it as a file in ${full(into, {}) ? place(into, ctx).words : (ctx.cwd ?? "the current folder")}${holds ? HOLDS : ""}`, level: far ? "danger" : "changes" });
    }
    out[0] = withStray(out[0]!, p);
    return out;
  };

const PACKAGE_FLAGS = /^(-D|-g|-E|-w|--save-dev|--save-exact|--global|--frozen-lockfile|--ignore-scripts|--silent|--prod|--production|--no-audit|--no-fund|--offline|--prefer-offline|--)$/;

const packages =
  (tool: string): Handler =>
  (args) => {
    const s = args[0]?.text ?? "";
    const rest = args.slice(1);
    const given = rest.filter((w) => !w.text.startsWith("-"));
    const names = listed(given.map((w) => w.raw));
    const odd = rest.find((w) => w.text.startsWith("-") && !PACKAGE_FLAGS.test(w.text));
    const unread = odd && strange(odd.text);
    if (["install", "i", "add", "ci"].includes(s) || (!s && tool === "yarn")) {
      const everywhere = rest.some((w) => w.text === "-g" || w.text === "--global") ? " for the whole computer" : "";
      const scripts = rest.some((w) => w.text === "--ignore-scripts") ? "" : ". Packages can run their own code while installing";
      return { says: `Downloads and installs ${names || "the project's packages"}${everywhere}${scripts}`, level: "changes", unread };
    }
    if (["uninstall", "remove", "rm", "un"].includes(s)) return { says: `Removes the package ${names}`, level: "changes", unread };
    if (s === "publish") return { says: "Publishes this package for everyone", level: "danger", unread };
    if (["dlx", "exec", "x"].includes(s)) return { says: `Downloads ${given[0]?.raw ?? "a package"} if it is missing and runs it`, level: "danger", unread: UNSEEN };
    if (["ls", "list", "outdated", "why", "view", "info", "-v", "--version"].includes(s)) return { says: "Shows information about packages", level: "reads", unread };
    if (["run", "run-script", "test", "t", "start", "build", "dev", "lint"].includes(s)) return { says: `Runs the project's ${quoted(s.startsWith("run") ? (given[0]?.raw ?? "") : s)} script`, level: "unknown", unread: "What the script does is in package.json, not here." };
    return { says: `Runs ${tool} ${s}`.trim(), level: "unknown", unread: `This reader does not know ${tool} ${s}`.trim() + "." };
  };

const downloadsAndRuns: Handler = (args) => ({ says: `Downloads ${args.find((w) => !w.text.startsWith("-"))?.raw ?? "a package"} if it is missing and runs it`, level: "danger", unread: UNSEEN });

/** Commands that carry another one: what is left after their own options is read as a command. */
const carries =
  (known: Known, { lead = "", own, skip = 0 }: { lead?: string; own?: ShellStep; skip?: number } = {}): Handler =>
  (args, ctx, reader) => {
    const p = parseArgs(args, known, true);
    const rest = p.rest.slice(skip);
    const out: ShellStep[] = own ? [own] : [];
    if (p.stray) out.push({ says: "Starts the next command in an unusual way", level: "unknown", unread: strange(p.stray) });
    if (!rest.length) return [...out, { says: "Runs a command it does not name", level: "unknown", unread: "The command to run is missing." }];
    return [...out, ...reader.command(rest, ctx).map((s) => (lead ? { ...s, says: lead + lowerFirst(s.says) } : s))];
  };
const asAdmin = { lead: "As administrator: ", own: { says: "Gives the next part full control of the computer", level: "danger" } as const };

/** A plain substitution, a line range, or a pattern to print or drop. sed can also write files and run commands. */
const SED_PLAIN = /^(s([^\w\s\\])(?:(?!\2)[^\\\n]|\\.)*\2(?:(?!\2)[^\\\n]|\\.)*\2[gip0-9]*|(\d+|\$)(,(\d+|\$))?[pdq]|\/(?:[^\\/\n]|\\.)*\/[pd])$/;

/** The other computer in user@host:path, [::1]:path or scp://host/path. */
const remoteOf = (w?: Word) => (w ? (/^(?:scp|rsync|sftp):\/\/(?:[^@/\s]*@)?([^/:\s]+)/.exec(w.text) ?? /^(?:[^@/\s]+@)?(\[[^\]]+\]|[^/:\s]+):/.exec(w.text))?.[1] : undefined);
const operands = (args: Word[]) => args.filter((w) => !w.text.startsWith("-"));
const HOLDS = ". That place decides what runs or who gets in later";
const ALL_SETTINGS: ShellStep = { says: "Prints every setting of this shell, which can include passwords and keys", level: "danger" };
/** Commands that do the same to every file they are given, wherever it stands. */
const TAKES_FILES = new Set(["cat", "head", "tail", "wc", "grep", "egrep", "fgrep", "ls", "stat", "file", "du", "echo", "touch", "chmod", "basename", "dirname", "realpath"]);

const COMMANDS: Record<string, Handler> = {
  ls: reads((p, c) => (p.rest.length ? `Lists ${files(p, c)}` : "Lists files"), { plain: "alhtrSR0dFGiApns", long: ["--all", "--human-readable", "--recursive", "--color", "--almost-all"] }),
  pwd: always("Shows the current folder", "reads"),
  cat: reads((p, c) => `Reads ${files(p, c)}`, { plain: "nbsAeEtTv", long: ["--number", "--show-all"] }),
  head: reads((p, c) => `Reads the start of ${files(p, c)}`, { plain: "qv0", value: "nc", longValue: ["--lines", "--bytes"] }),
  tail: reads((p, c) => `Reads the end of ${files(p, c)}`, { plain: "fFrqv0", value: "nc", long: ["--follow"], longValue: ["--lines", "--bytes"] }),
  wc: reads((p, c) => `Counts lines or words in ${files(p, c)}`, { plain: "lwcmL", long: ["--lines", "--words"] }),
  grep: reads(
    (p, c) => {
      const pattern = valuesOf(p, "-e")[0];
      const sought = pattern ?? p.rest[0];
      const from = pattern ? 0 : 1;
      const where = p.rest.length <= from && !c.piped && !c.items && has(p, "-r", "-R", "--recursive") ? "the current folder" : files(p, c, from);
      if (!sought) return `Searches ${where}`;
      return has(p, "-v", "--invert-match") ? `Reads ${where}, leaving out lines with ${quoted(sought.text)}` : `Searches ${where} for ${quoted(sought.text)}`;
    },
    { plain: "rRinvlLcoEFPwxhHqsaz", value: "emABC", long: ["--recursive", "--ignore-case", "--line-number", "--color", "--count", "--only-matching", "--invert-match"], longValue: ["--include", "--exclude", "--exclude-dir", "--max-count"] },
    true,
  ),
  rg: reads((p, c) => `Searches ${p.rest.length > 1 ? files(p, c, 1) : c.piped ? "what the step before prints" : "the current folder"} for ${quoted(p.rest[0]?.text ?? "")}`, {
    plain: "inlwcoFSuUsHNPap",
    value: "gtTmABCe",
    long: ["--files", "--hidden", "--no-ignore", "--json", "--multiline", "--count"],
    longValue: ["--glob", "--type", "--max-count", "--sort"],
  }, true),
  sort: reads((p, c) => `Sorts ${files(p, c)}`, { plain: "rnuhfbdgVs", value: "kt", long: ["--reverse", "--numeric-sort", "--unique", "--human-numeric-sort"], longValue: ["--key"] }),
  // Its second name is a file it writes.
  uniq: (args, ctx) => {
    const p = parseArgs(args, { plain: "cdui", value: "fsw", long: ["--count", "--repeated", "--unique"] });
    return withStray(p.rest[1] ? writes(p.rest[1], false, ctx) : { says: `Drops repeated lines from ${files(p, ctx)}`, level: "reads" }, p);
  },
  cut: reads((p, c) => `Takes columns from ${files(p, c)}`, { plain: "sn", value: "dfcb", long: ["--complement"], longValue: ["--delimiter", "--fields"] }),
  tr: reads((_, c) => `Swaps characters in ${c.piped ? "what the step before prints" : "its input"}`, { plain: "dscC" }),
  diff: reads((p, c) => `Compares ${files(p, c)}`, { plain: "urqNbwBiyac", value: "U", long: ["--brief", "--recursive", "--unified", "--color"] }),
  jq: (args, ctx) => {
    const p = parseArgs(args, { plain: "rcMSensaCj", long: ["--raw-output", "--compact-output", "--slurp", "--exit-status", "--sort-keys"] });
    const step = looks({ says: `Picks data out of ${files(p, ctx, 1)}`, level: "reads" }, p.rest.slice(1), ctx);
    return withStray(/\benv\b|\$ENV/.test(p.rest[0]?.text ?? "") ? { says: `${step.says}, and out of the settings of this shell, which can include passwords and keys`, level: "danger" } : step, p);
  },
  stat: reads((p, c) => `Shows the size and dates of ${files(p, c)}`, { plain: "LxF", value: "fct", longValue: ["--format"] }),
  file: reads((p, c) => `Says what kind of file ${files(p, c)} is`, { plain: "bIiL", long: ["--brief", "--mime-type", "--mime"] }),
  du: reads((p, c) => `Measures the size of ${p.rest.length ? files(p, c) : "the current folder"}`, { plain: "shakmcxg", value: "d", long: ["--summarize", "--human-readable"], longValue: ["--max-depth"] }),
  df: reads(() => "Shows free disk space", { plain: "hkmiTPlg", long: ["--human-readable"] }),
  tree: reads((p, c) => (p.rest.length ? `Lists ${files(p, c)}` : "Lists files"), { plain: "adfhsCDp", value: "LIP" }),
  basename: reads(() => "Takes the name out of a path", { plain: "a", value: "s" }),
  dirname: reads(() => "Takes the folder out of a path", {}),
  realpath: reads(() => "Works out a full path", { plain: "sm" }),
  which: reads(() => "Finds where a program is", { plain: "as" }),
  whoami: always("Shows the user name", "reads"),
  uname: reads(() => "Shows the system's name", { plain: "asrmnpov" }),
  ps: always("Lists running programs", "reads"),
  sleep: always("Waits", "reads"),
  wait: always("Waits for what runs in the background", "reads"),
  true: always("Does nothing", "reads"),
  ":": always("Does nothing", "reads"),
  false: always("Does nothing, and reports a failure", "reads"),
  exit: always("Stops here", "reads"),
  // `test -v` works out what is between the brackets of a name, and some shells do for every number compared.
  test: (args) => {
    const odd = args.find((w) => /^-[vR]$/.test(w.text) || (!w.dynamic && /[$`]/.test(w.text)));
    return { says: "Checks a condition", level: "reads", unread: odd && `${odd.raw} may run a command here.` };
  },
  read: (args, _, reader) => {
    const p = parseArgs(args, { plain: "r" });
    return withStray({ says: `Takes a line of input as ${listed(p.rest.map((w) => w.raw)) || "a value"}`, level: "reads", unread: p.rest.map((w) => reader.names(w)).find(Boolean) }, p);
  },
  // Anything but a format as its first word can set the clock.
  date: (args) => {
    const odd = args.find((w) => !/^(\+|-u$|-R$|-I)/.test(w.text));
    return { says: "Shows the date", level: "reads", unread: odd && `${odd.raw} may set the clock instead.` };
  },
  echo: (args) => ({ says: args.length ? `Prints ${quoted(args.map((w) => w.text).join(" "))}` : "Prints an empty line", level: "reads" }),
  printf: (args) => ({ says: "Prints text", level: "reads", unread: args[0]?.text.startsWith("-") ? strange(args[0].text) : undefined }),
  set: (args) => {
    if (!args.length) return ALL_SETTINGS;
    const odd = args.find((w, i) => !/^[-+][euxo]+$/.test(w.text) && !(w.text === "pipefail" && /o$/.test(args[i - 1]?.text ?? "")));
    return { says: "Sets how the shell treats errors", level: "reads", unread: odd && strange(odd.raw) };
  },
  base64: reads((p, c) => `${has(p, "-d", "-D", "--decode") ? "Decodes" : "Encodes"} ${files(p, c)}`, { plain: "dD", value: "wib", long: ["--decode"] }),
  sed: (args, ctx) => {
    const inPlace = args.some((w) => /^(-[nErs]*i|--in-place)/.test(w.text));
    // -i takes a suffix, attached or (on a Mac) as an empty next word.
    const own = args.filter((w, i) => !/^(-i|--in-place)/.test(w.text) && !(args[i - 1]?.text === "-i" && w.text === ""));
    const p = parseArgs(own, { plain: "nErsi", value: "e", long: ["--quiet", "--regexp-extended"], longValue: ["--expression"] });
    const given = valuesOf(p, "-e", "--expression");
    const scripts = given.length ? given : p.rest.slice(0, 1);
    const what = files(p, ctx, given.length ? 0 : 1);
    const named = p.rest.slice(given.length ? 0 : 1);
    const odd = scripts.find((s) => !SED_PLAIN.test(s.text));
    const unread = odd && `The edit ${quoted(odd.text)} is more than this reader follows.`;
    if (!inPlace) return withStray(looks({ says: `Prints ${what} with changes`, level: "reads", unread }, named, ctx), p);
    const spots = named.map((w) => landing(w, ctx));
    return withStray({ says: `Edits ${what} in place${spots.some((x) => x.holds) ? HOLDS : ""}`, level: spots.some((x) => x.far) ? "danger" : "changes", unread }, p);
  },
  awk: (args, ctx) => {
    const p = parseArgs(args, { value: "F" });
    const plain = !/system|getline|close|fflush|include|load|ENVIRON|[|>@]/.test(p.rest[0]?.text ?? "");
    return withStray(looks({ says: `Picks text out of ${files(p, ctx, 1)}`, level: "reads", unread: plain ? undefined : "The awk program may write files, run commands or show settings." }, p.rest.slice(1), ctx), p);
  },
  find: (args, ctx, reader) => {
    const at = args.findIndex((w) => /^[-(!]/.test(w.text));
    const roots = at < 0 ? args : args.slice(0, at);
    const where = listed(roots.map((w) => place(w, ctx).words)) || (ctx.cwd ?? "the current folder");
    const tests = at < 0 ? [] : args.slice(at);
    const look: ShellStep = { says: `Finds files in ${where.replace(/^everything in /, "")}`, level: "reads" };
    const out = [look];
    for (let i = 0; i < tests.length; i++) {
      const t = tests[i]!.text;
      if (t === "-delete") out.push({ says: "Deletes every file found. They do not go to the trash", level: "danger" });
      else if (/^-(exec|execdir|ok|okdir)$/.test(t)) {
        let end = i + 1;
        while (end < tests.length && tests[end]!.text !== ";" && !(tests[end]!.text === "+" && tests[end - 1]!.text === "{}")) end++;
        const [program, ...own] = tests.slice(i + 1, end);
        if (!program) look.unread ??= "The command to run is missing.";
        else if (program.text.includes("{}")) out.push({ says: "Runs every file found, as a program", level: "danger", unread: UNSEEN });
        else {
          const steps = reader.command([program, ...own.filter((w) => w.text !== "{}")], { ...ctx, piped: false, items: "every file found" });
          // For the rest it matters where the file goes: `tee {}` and `uniq a {}` write to it.
          out.push(...(TAKES_FILES.has(program.text) ? steps : steps.map((s) => (s.level === "danger" ? s : { ...s, unread: s.unread ?? "What that does to each file found is not worked out here." }))));
        }
        i = end;
      } else if (/^-(name|iname|path|ipath|type|size|mtime|mmin|newer|maxdepth|mindepth|user|group|perm|regex|atime|ctime)$/.test(t)) {
        const value = tests[++i];
        if (value && /name|path/.test(t) && hits(SECRET, value.text)) Object.assign(look, looks({ ...look }, [value], ctx));
      } else if (!/^(-(print|print0|not|o|or|a|and|empty|depth|prune|L|H|P|E|ls|follow|xdev|mount|readable|writable|executable)|!|\(|\))$/.test(t)) look.unread ??= strange(t);
    }
    return out;
  },
  rm,
  unlink: rm,
  rmdir: (args, ctx) => {
    const p = parseArgs(args, { plain: "pv", long: ["--parents"] });
    return withStray({ says: `Deletes the empty folder ${files(p, ctx)}`, level: "changes" }, p);
  },
  shred: (args, ctx) => ({ says: `Destroys ${listed(operands(args).map((w) => place(w, ctx).words)) || ctx.items || "files"} so it cannot be recovered`, level: "danger" }),
  truncate: (args, ctx) => ({ says: `Cuts ${files(parseArgs(args, { plain: "c", value: "s", longValue: ["--size"] }), ctx)} to a set size. What is cut is lost`, level: "danger" }),
  dd: (args) => {
    const out = args.find((w) => w.text.startsWith("of="));
    return { says: out ? `Writes raw data straight over ${out.raw.slice(3)}` : "Copies raw data", level: "danger" };
  },
  mv: (args, ctx) => {
    const p = parseArgs(args, { plain: "fnvi", long: ["--force", "--no-clobber", "--verbose"] });
    const to = p.rest.at(-1);
    if (p.rest.length < 2 || !to) return { says: "Moves files", level: "unknown", unread: "It does not say from where, or where to." };
    const from = p.rest.slice(0, -1).map((w) => place(w, ctx));
    const what = listed(from.map((x) => x.words));
    if (to.text === "/dev/null") return withStray({ says: `Destroys ${what} by moving it into nothing`, level: "danger" }, p);
    const { holds, far } = landing(to, ctx, p.rest.slice(0, -1));
    return withStray(looks({ says: `Moves ${what} to ${to.text === "." ? "the current folder" : place(to, ctx).words}, replacing a file of the same name${holds ? HOLDS : ""}`, level: far || from.some((x) => x.wide) ? "danger" : "changes" }, p.rest, ctx), p);
  },
  cp: (args, ctx) => {
    const p = parseArgs(args, { plain: "rRapfnviLPc", long: ["--recursive", "--archive", "--force", "--no-clobber"] });
    const to = p.rest.at(-1);
    if (p.rest.length < 2 || !to) return { says: "Copies files", level: "unknown", unread: "It does not say from where, or where to." };
    const { holds, far } = landing(to, ctx, p.rest.slice(0, -1));
    const says = `Copies ${listed(p.rest.slice(0, -1).map((w) => place(w, ctx).words))} to ${to.text === "." ? "the current folder" : place(to, ctx).words}, replacing files of the same name${holds ? HOLDS : ""}`;
    return withStray(looks({ says, level: far ? "danger" : "changes" }, p.rest, ctx), p);
  },
  ln: (args, ctx) => {
    const p = parseArgs(args, { plain: "sfnv", long: ["--symbolic", "--force"] });
    const to = p.rest.at(-1);
    // Whatever is written to the link later lands on what it points at.
    const far = !!to && (landing(to, ctx, p.rest.slice(0, -1)).far || p.rest.slice(0, -1).some((w) => landing(w, ctx).far));
    return withStray({ says: `Makes a link${to ? ` at ${to.raw}` : ""}${p.rest.length > 1 ? ` to ${place(p.rest[0]!, ctx).words}` : ""}${has(p, "-f", "--force") ? ", replacing what is there" : ""}`, level: far ? "danger" : "changes" }, p);
  },
  mkdir: (args, ctx) => {
    const p = parseArgs(args, { plain: "pv", value: "m", long: ["--parents"] });
    return withStray({ says: `Makes the folder ${files(p, ctx)}`, level: "changes" }, p);
  },
  touch: (args, ctx) => {
    const p = parseArgs(args, { plain: "acm", value: "trd" });
    return withStray({ says: `Creates ${files(p, ctx)}, or updates its date`, level: "changes" }, p);
  },
  tee: (args, ctx) => {
    const p = parseArgs(args, { plain: "ai", long: ["--append"] });
    const out = p.rest.filter((w) => !PIPES.test(w.text)).map((w) => writes(w, has(p, "-a", "--append"), ctx));
    if (!out.length) out.push({ says: "Passes text along", level: "reads" });
    out[0] = withStray(out[0]!, p);
    return out;
  },
  chmod: (args, ctx) => {
    const mode = args.find((w) => /^([ugoa]*[-+=][rwxXst]*|[0-7]{3,4})(,|$)/.test(w.text));
    const p = parseArgs(args.filter((w) => w !== mode), { plain: "Rvf", long: ["--recursive"] });
    const everyone = mode && /^[0-7]?[0-7][0-7][2367]$|(^|,)[ugoa]*[oa][ugoa]*[+=][rx]*w/.test(mode.text);
    const powers = mode && /^[2-7][0-7]{3}$|[+=][rwx]*s/.test(mode.text);
    const deep = has(p, "-R", "--recursive");
    // Opening a key to others, or touching the system's own files, is never small.
    const opens = mode && /^[0-7]?[0-7]([4-7][0-7]|[0-7][4-7])$|(^|,)([ugoa]*[goa][ugoa]*)?[+=][wx]*r/.test(mode.text) && p.rest.some((w) => hits(SECRET, full(w, ctx)));
    const system = p.rest.some((w) => SYSTEM.test(full(w, ctx)));
    return withStray({ says: `Changes who can read, write or run ${files(p, ctx)}${deep ? " and everything inside" : ""}${everyone ? ". Everyone on this computer will be able to change it" : ""}${powers ? ". It will run with its owner's powers" : ""}${opens ? ". Others will be able to read a file that usually holds passwords or keys" : ""}`, level: everyone || powers || deep || opens || system ? "danger" : "changes" }, p);
  },
  chown: (args, ctx) => ({ says: `Changes the owner of ${listed(operands(args).slice(1).map((w) => place(w, ctx).words)) || ctx.items || "files"}`, level: "danger" }),
  tar: (args, ctx) => {
    const old = args[0] && /^[a-zA-Z]+$/.test(args[0].text) ? [{ ...args[0], text: `-${args[0].text}` }, ...args.slice(1)] : args;
    const p = parseArgs(old, { plain: "xctzjJvkpa", value: "fC", long: ["--extract", "--create", "--list", "--gzip", "--verbose"], longValue: ["--file", "--directory", "--exclude", "--strip-components"] });
    const archive = valuesOf(p, "-f", "--file").at(-1);
    const name = archive?.raw.replace(/^-\w*f/, "") || "an archive";
    const into: Word = valuesOf(p, "-C", "--directory").at(-1) ?? { raw: ".", text: ".", subs: [] };
    if (has(p, "-x", "--extract")) {
      const { holds, far } = landing(into, ctx);
      const named = full(into, {}) ? place(into, ctx) : { words: ctx.cwd ?? "the current folder", wide: false };
      return withStray({ says: `Unpacks ${name} into ${named.words}, replacing files of the same name${holds ? HOLDS : ""}`, level: far || named.wide ? "danger" : "changes" }, p);
    }
    if (has(p, "-c", "--create")) {
      const onto = archive && archive.text !== "-" ? writes(archive, false, ctx) : undefined;
      return withStray({ says: `Packs ${files(p, ctx)} into ${name}${onto && landing(archive!, ctx).holds ? HOLDS : ""}`, level: onto?.level ?? "changes" }, p);
    }
    if (has(p, "-t", "--list")) return withStray({ says: `Lists what is in ${name}`, level: "reads" }, p);
    return { says: "Works on an archive", level: "unknown", unread: "It does not say whether it packs or unpacks." };
  },
  kill: (args) => ({ says: `Stops the program ${listed(operands(args).map((w) => (w.dynamic ? `whose number ${w.dynamic} gives` : w.raw))) || "it is given"}`, level: "danger" }),
  pkill: (args) => ({ says: `Stops every program that matches ${quoted(args.at(-1)?.text ?? "")}`, level: "danger" }),
  killall: (args) => ({ says: `Stops every program called ${quoted(args.at(-1)?.text ?? "")}`, level: "danger" }),
  shutdown: always("Turns the computer off, or restarts it", "danger"),
  reboot: always("Restarts the computer", "danger"),
  mkfs: (args) => ({ says: `Erases the disk ${args.at(-1)?.raw ?? "it is given"}`, level: "danger" }),
  git,
  curl: fetches(CURL),
  wget: fetches(WGET),
  nc: (args) => ({ says: `Opens a raw network connection (${args.map((w) => w.raw).join(" ")})`, level: "danger" }),
  scp: (args, ctx) => {
    const p = parseArgs(args, { plain: "rpqCv", value: "iPl" });
    const to = p.rest.at(-1);
    const names = listed(p.rest.slice(0, -1).map((w) => w.raw)) || "files";
    const host = remoteOf(to);
    if (host) return withStray({ says: `Sends ${names} to ${host}`, level: "danger" }, p);
    const { holds, far } = to ? landing(to, ctx, p.rest.slice(0, -1)) : { holds: false, far: false };
    return withStray({ says: `Copies ${names} to ${!to ? "this computer" : to.text === "." ? "the current folder" : place(to, ctx).words}${holds ? HOLDS : ""}`, level: far ? "danger" : "changes" }, p);
  },
  rsync: (args, ctx) => {
    const p = parseArgs(args, { plain: "avzhrPntulcpogDx", long: ["--archive", "--verbose", "--delete", "--dry-run", "--progress", "--compress", "--recursive", "--stats", "--checksum"], longValue: ["--exclude", "--include"] });
    const to = p.rest.at(-1);
    const host = remoteOf(to);
    const names = listed(p.rest.slice(0, -1).map((w) => w.raw)) || "files";
    const dest = host ?? (!to ? "somewhere" : to.text === "." ? "the current folder" : place(to, ctx).words);
    if (has(p, "-n", "--dry-run")) return withStray({ says: `Shows what it would copy from ${names} to ${dest}`, level: "reads" }, p);
    const wipes = has(p, "--delete");
    const { holds, far } = to && !host ? landing(to, ctx, p.rest.slice(0, -1)) : { holds: false, far: false };
    return withStray({ says: `${host ? "Sends" : "Copies"} ${names} to ${dest}${wipes ? ". Files there that are not in the source are deleted" : ""}${holds ? HOLDS : ""}`, level: host || wipes || far ? "danger" : "changes" }, p);
  },
  ssh: (args, ctx, reader) => {
    const p = parseArgs(args, { plain: "tTqvAnNC0", value: "ipl" }, true);
    const [host, ...rest] = p.rest;
    const name = host?.raw.replace(/^.*@/, "") ?? "another computer";
    const out: ShellStep[] = p.stray ? [{ says: `Connects to ${name} in an unusual way`, level: "unknown", unread: strange(p.stray) }] : [];
    if (!rest.length) return [...out, { says: `Opens a session on ${name}`, level: "unknown", unread: "What is typed there is not visible here." }];
    const steps = reader.inner(rest.map((w) => w.text).join(" "), { ...ctx, input: undefined }, true);
    if (rest.some((w) => w.dynamic || w.odd)) steps.push({ says: "Part of that command is worked out first", level: "danger", unread: "Whatever comes out is run there too." });
    if (ctx.piped || ctx.fed) out.push({ says: `Sends ${ctx.fed ? "a file" : "what the step before prints"} to ${name}`, level: "danger" });
    // On a machine other people may use, a change is never small.
    return [...out, ...steps.map((s) => ({ ...s, says: `On ${name}: ${lowerFirst(s.says)}`, level: s.level === "changes" ? ("danger" as const) : s.level }))];
  },
  npm: packages("npm"),
  pnpm: packages("pnpm"),
  yarn: packages("yarn"),
  npx: downloadsAndRuns,
  bunx: downloadsAndRuns,
  pnpx: downloadsAndRuns,
  uvx: downloadsAndRuns,
  make: (args) => ({ says: `Runs the project's make steps${args.length ? ` (${args.map((w) => w.raw).join(" ")})` : ""}`, level: "unknown", unread: "What they do is in the Makefile, not here." }),
  source: (args) => ({ says: `Runs ${args[0]?.raw ?? "a file"} inside this shell`, level: "unknown", unread: "It can change what every later command means." }),
  eval: (args, ctx, reader) => {
    const steps = reader.inner(args.map((w) => w.text).join(" "), ctx, false);
    const built = args.find((w) => w.dynamic || w.odd);
    if (built) steps.push({ says: `Runs text worked out on the spot (${built.raw})`, level: "danger", unread: "Whatever comes out is run as a command." });
    return steps;
  },
  sudo: carries({ plain: "nEHkS", value: "ug", long: ["--non-interactive", "--preserve-env"], longValue: ["--user"] }, asAdmin),
  doas: carries({ plain: "n", value: "u" }, asAdmin),
  nohup: carries({}),
  time: carries({ plain: "p" }),
  nice: carries({ value: "n" }),
  builtin: carries({}),
  exec: carries({}),
  caffeinate: carries({ plain: "dimsu", value: "t" }),
  timeout: carries({ value: "sk", long: ["--foreground"], longValue: ["--signal", "--kill-after"] }, { skip: 1 }),
  command: (args, ctx, reader) => (/^-[vV]$/.test(args[0]?.text ?? "") ? { says: `Checks whether ${args[1]?.raw ?? "a program"} is installed`, level: "reads" } : carries({})(args, ctx, reader)),
  xargs: (args, ctx, reader) => {
    const p = parseArgs(args, { plain: "0rtx", value: "nPILd", long: ["--null", "--no-run-if-empty"], longValue: ["--max-args", "--max-procs"] }, true);
    const mark = valuesOf(p, "-I")[0]?.text ?? "{}";
    if (p.values.has("-I") && p.rest[0]?.text.includes(mark)) return { says: "Runs every item the step before lists, as a command", level: "danger", unread: "The items are not visible here." };
    const run = p.rest.filter((w) => w.text !== mark);
    if (!run.length) return withStray({ says: "Prints the items it is given", level: "reads" }, p);
    const steps = reader.command(run, { ...ctx, piped: false, items: "every item the step before lists" });
    steps[0] = withStray(steps[0]!, p);
    // The list can hold anything, options included.
    return steps.map((s) => (s.level === "danger" ? s : { ...s, unread: s.unread ?? "The items are not visible here." }));
  },
  env: (args, ctx, reader) => {
    const p = parseArgs(args, { plain: "i0", value: "u", long: ["--ignore-environment"] }, true);
    if (p.rest.every((w) => ASSIGN.test(w.raw))) return withStray(ALL_SETTINGS, p);
    const steps = reader.command(p.rest, ctx);
    return p.stray ? [{ says: "Starts the next command in an unusual way", level: "unknown", unread: strange(p.stray) }, ...steps] : steps;
  },
  printenv: always("Prints settings of this shell, which can include passwords and keys", "danger"),
};
COMMANDS["."] = COMMANDS.source!;
COMMANDS["["] = COMMANDS.test!;
COMMANDS.egrep = COMMANDS.fgrep = COMMANDS.grep!;
COMMANDS.gawk = COMMANDS.mawk = COMMANDS.awk!;
COMMANDS.ncat = COMMANDS.netcat = COMMANDS.telnet = COMMANDS.nc!;
COMMANDS.halt = COMMANDS.poweroff = COMMANDS.shutdown!;
for (const name of RUNS_SHELL) COMMANDS[name] = shell;
for (const name of Object.keys(RUNS_CODE)) COMMANDS[name] = runsCode(name);

/** They only show or compare a value, or say themselves what an unknown one does. For the rest it can change what happens. */
const SHOWS_VALUES = new Set(["echo", "printf", "test", "[", "exit", "sleep", "true", ":", "eval", "ssh", "kill", "sudo", "doas", "nohup", "time", "nice", "command", "builtin", "exec", "caffeinate", "timeout", "xargs", "env", ...RUNS_SHELL]);
const OPENERS = new Set(["if", "then", "else", "elif", "while", "until", "do", "!", "{"]);
const CLOSERS = new Set(["fi", "done", "}"]);
/** Constructions and builtins that change what later words mean. */
const NOT_FOLLOWED = new Set(["case", "esac", "select", "function", "coproc", "[[", "alias", "unalias", "trap", "enable", "hash", "shopt", "bind"]);
const ASSIGN = /^([A-Za-z_]\w*)(\[[^\]]*\])?\+?=/;
const HARMLESS_ENV = /^(NODE_ENV|CI|DEBUG|LANG|LC_\w+|TZ|PORT|NO_COLOR|FORCE_COLOR|COLUMNS|LINES|TERM)$/;
// PS4 and the prompts run the commands in them; zsh ties `path` to PATH.
const BENDING_ENV = /^(IFS|ENV|BASH_ENV|SHELL|HOME|CDPATH|SHELLOPTS|BASHOPTS|LD_\w+|DYLD_\w+|GIT_\w+|PS\d|R?PROMPT\d?|LESS(OPEN|CLOSE)|f?path|cdpath|\w*_(RSH|COMMAND|SHELL)|\w*(PAGER|EDITOR|OPTIONS|OPTS|FLAGS|PATH))$/;
const NAME = /^[A-Za-z_]\w*$/;

/* ── Reader ── */

class Reader {
  /** Set once something earlier can change what later names mean. */
  private bent = "";
  /** Where an earlier cd went, and whether the next command only runs if it got there. */
  private folder?: { name: string; sure: boolean };

  /** A word that names a variable to be set. Says what is wrong with that, if anything. */
  names(w: Word): string | undefined {
    if (!NAME.test(w.text)) {
      this.bent ||= `What ${w.raw} set is not known, so this may not mean what it says.`;
      return `${w.raw} is not a plain name, so what gets set is not known.`;
    }
    if (!BENDING_ENV.test(w.text)) return undefined;
    this.bent ||= `${w.text} was changed earlier, so this may not mean what it says.`;
    return `${w.text} can change which program really runs.`;
  }

  read(tokens: Token[], ctx: Pick<Ctx, "depth" | "items">): ShellStep[] {
    const out: ShellStep[] = [];
    const outside: (typeof this.folder)[] = [];
    let parts: Exclude<Token, { t: "op" }>[] = [];
    let joined = "";
    const flush = (next: string) => {
      const pipe = (op: string) => op === "|" || op === "|&";
      if (parts.length) {
        const before = this.folder;
        const folder = before && (/^\.\.(\/\.\.)*$/.test(straighten(before.name)) ? "a folder above this one" : before.name);
        const cwd = before && (before.sure ? folder : `${folder} (or here, if moving there failed)`);
        const steps = this.simple(parts, { ...ctx, cwd, folder: before?.name, piped: pipe(joined) });
        out.push(...(joined === "||" ? steps.map((s) => ({ ...s, says: `If that fails: ${lowerFirst(s.says)}` })) : steps));
        // A cd inside a pipe, or in the background, moves nobody else.
        if (pipe(joined) || pipe(next) || next === "&") this.folder = before;
        parts = [];
        if (this.folder && next !== "&&" && !pipe(next)) this.folder = { ...this.folder, sure: false };
      } else if (next === "\n" && /^(\||\|&|&&|\|\|)$/.test(joined)) return; // The line goes on after an operator.
      joined = next;
    };
    for (const k of tokens) {
      if (k.t !== "op") parts.push(k);
      else if (k.v === "(") {
        if (parts.length) throw new Unreadable("It defines a function or uses a pattern, so names may not mean what they say.");
        outside.push(this.folder);
      } else if (k.v === ")") {
        flush(";");
        this.folder = outside.pop();
      } else if (k.v === "#") out.push({ says: "Has a note after a #", level: "unknown", unread: "The note has signs such as ; or > in it. Some terminals do not know # and would run them." });
      else if (k.v === ";;") throw new Unreadable("It has a case block this reader does not follow.");
      else flush(k.v);
    }
    flush("");
    return out;
  }

  /** A command inside another one. It runs in its own shell unless `apart` is false; "true" also starts from another folder. */
  inner(source: string, ctx: Ctx, elsewhere?: boolean): ShellStep[] {
    if (ctx.depth >= MAX_DEPTH) throw new Unreadable(TOO_DEEP);
    const before = this.folder;
    if (elsewhere) this.folder = undefined;
    const steps = this.read(new Lexer(source, ctx.depth).run(), { depth: ctx.depth + 1, items: ctx.items });
    if (elsewhere !== false) this.folder = before;
    return steps.length ? steps : [{ says: "Runs an empty command", level: "reads" }];
  }

  private simple(parts: Exclude<Token, { t: "op" }>[], ctx: Ctx): ShellStep[] {
    const words = parts.flatMap((p) => (p.t === "word" ? [p.w] : []));
    const redirs = parts.flatMap((p) => (p.t === "redir" ? [p] : []));
    const out: ShellStep[] = [];
    // What a word is made of runs before the command that uses it, in a shell of its own.
    for (const sub of [...words, ...redirs.map((r) => r.target)].flatMap((w) => w.subs)) {
      const before = this.folder;
      out.push(...this.read(sub, { depth: ctx.depth + 1 }).map((s) => ({ ...s, says: `First, for its result: ${lowerFirst(s.says)}` })));
      this.folder = before;
    }
    for (const { sum } of [...words, ...redirs.map((r) => r.target)]) if (sum) out.push({ says: `Works out ${sum}`, level: "unknown", unread: NAMED_SUM });

    // The last one wins, and one with another number in front is not what the command reads.
    const stdin = redirs.findLast((r) => r.v.startsWith("<") && !r.fd);
    const input = stdin && (stdin.body ?? (stdin.v === "<<<" ? stdin.target.text : undefined));

    while (words.length && OPENERS.has(words[0]!.raw)) words.shift();
    if (words.length && CLOSERS.has(words[0]!.raw)) words.shift();
    if (words[0]?.raw === "for") {
      const plain = words[2]?.raw === "in";
      const named = words[1] && this.names(words[1]);
      out.push({ says: `Repeats what follows for each of ${plain ? listed(words.slice(3).map((w) => w.raw)) || "nothing" : "its items"}`, level: "reads", unread: plain ? named : "This loop is written in a way this reader does not follow." });
    } else if (words.length) out.push(...this.command(words, { ...ctx, input, fed: !!stdin && input === undefined && stdin.v !== "<&" }));

    for (const { v, target } of redirs) {
      if (PIPES.test(target.text) || v.startsWith("<<") || (/&$/.test(v) && /^(\d+|-)$/.test(target.text))) continue;
      const unread = target.dynamic || target.odd ? `${target.raw} is not shown here.` : undefined;
      if (v === "<" && !/^\/dev\/(tcp|udp)\//.test(target.text)) out.push({ says: `Reads ${place(target, ctx).words}`, level: hits(SECRET, full(target, ctx)) ? "danger" : "reads", unread });
      else {
        const step = writes(target, v.endsWith(">>"), ctx);
        out.push({ ...step, says: words.length || v === ">>" ? step.says : `Empties ${place(target, ctx).words}`, level: unread ? "danger" : step.level, unread });
      }
    }
    return this.bent ? out.map((s) => ({ ...s, unread: s.unread ?? this.bent })) : out;
  }

  command(all: Word[], ctx: Ctx): ShellStep[] {
    const out: ShellStep[] = [];
    // NAME=value before a command, or alone.
    let at = 0;
    for (; all[at] && ASSIGN.test(all[at]!.raw); at++) {
      const w = all[at]!;
      const [, name = "", index] = ASSIGN.exec(w.raw)!;
      const alone = !all.slice(at + 1).some((x) => !ASSIGN.test(x.raw));
      const bends = BENDING_ENV.test(name);
      if (HARMLESS_ENV.test(name) && !w.dynamic && !alone) continue;
      if (alone && !bends) out.push({ says: `Remembers a value as ${name}`, level: "reads", unread: w.odd ?? (index && !/^\[\d*\]$/.test(index) ? NAMED_SUM : undefined) });
      else out.push({ says: `Sets ${name}${alone ? "" : " for the next command"}`, level: "unknown", unread: bends ? `${name} can change which program really runs.` : `${name} can change what the command does.` });
      if (alone && bends) this.bent = `${name} was changed earlier, so this may not mean what it says.`;
    }
    const words = all.slice(at);
    const [head, ...args] = words;
    if (!head) return out;
    const line = quoted(words.map((w) => w.raw).join(" "));
    if (head.dynamic || head.odd || (head.raw !== "[" && /[*?[\]{}]/.test(head.raw))) return [...out, { says: `Runs ${line}`, level: "danger", unread: head.dynamic ? `Which command that is depends on ${head.dynamic}.` : (head.odd ?? "Which command that is depends on the files here.") }];
    if (NOT_FOLLOWED.has(head.text)) throw new Unreadable(`It uses ${quoted(head.text)}, which this reader does not follow.`);

    // Only the usual system folders: ./ls or /tmp/ls is somebody's own program.
    const name = head.text.replace(/^(\/usr(\/local)?|\/opt\/homebrew)?\/s?bin\//, "");
    if (name === "cd" || name === "pushd") {
      const p = parseArgs(args, { plain: "LP" });
      const to = p.rest[0];
      const known = to && !to.dynamic && to.text !== "-";
      this.folder = { name: !to ? "~" : known && this.folder && !/^[/~]/.test(to.text) ? `${this.folder.name}/${to.text}` : to.raw, sure: true };
      return [...out, withStray({ says: `Moves to ${!to ? "your home folder" : !known ? to.raw : /^\.\.(\/\.\.)*$/.test(straighten(to.text)) ? `a folder above this one (${to.text})` : to.text}`, level: "reads", unread: to && !known ? `${to.raw} is not shown here, so neither is where the next steps happen.` : undefined }, p)];
    }
    if (["export", "declare", "local", "typeset", "readonly"].includes(name)) {
      if (!args.length) return [...out, ALL_SETTINGS];
      const flag = args.find((w) => w.text.startsWith("-"));
      if (flag) {
        this.bent ||= "A setting of this shell was changed earlier, so this may not mean what it says.";
        return [...out, { says: "Changes a setting of this shell", level: "unknown", unread: strange(flag.text) }];
      }
      for (const w of args) {
        const set = w.text.split(/\+?=/, 1)[0]!;
        const unread = this.names({ ...w, text: set }) ?? (name === "export" && !HARMLESS_ENV.test(set) ? `${set} can change what later commands do.` : undefined);
        out.push({ says: name === "export" ? `Passes ${set} on to later commands` : `Remembers a value as ${set}`, level: "reads", unread });
      }
      return out;
    }

    const known = Object.hasOwn(COMMANDS, name) ? COMMANDS[name]! : /^mkfs\.\w+$/.test(name) ? COMMANDS.mkfs! : undefined;
    if (!known) return [...out, { says: `Runs ${line}`, level: "unknown", unread: name.includes("/") ? "What that program does is not visible here." : `This reader does not know ${quoted(name)}.` }];
    const steps = [known(args, ctx, this)].flat();
    if (known === COMMANDS.source) this.bent = "A file was run in this shell earlier, so this may not mean what it says.";
    if (!SHOWS_VALUES.has(name)) {
      const hidden = args.find((w) => w.odd || w.dynamic);
      if (hidden) steps[0] = { ...steps[0]!, unread: steps[0]!.unread ?? hidden.odd ?? `It depends on ${hidden.dynamic}, which is not shown here.` };
    }
    return [...out, ...steps];
  }
}

const ORDER: ShellLevel[] = ["reads", "changes", "unknown", "danger"];

/**
 * What a shell command does, step by step, in plain words. It never runs anything and never says a command is safe: a
 * command, an option or a construction it does not know comes back as "unknown" with the reason, and `complete` is false.
 */
export function readShell(command: string): ShellReading {
  const refuse = (says: string, unread: string, level: ShellLevel = "unknown"): ShellReading => ({ steps: [{ says, level, unread }], level, complete: false });
  const source = command.replace(/\r\n/g, "\n").trim();
  if (!source) return refuse("There is no command here.", "Nothing to read.");
  if (source.length > MAX_LENGTH) return refuse("This command was not read.", "It is too long for this reader.");
  if (HIDDEN.test(source)) return refuse("This command was not read.", "It has invisible characters, so what you see is not what runs.", "danger");
  let steps: ShellStep[];
  try {
    steps = new Reader().read(new Lexer(source).run(), { depth: 0 });
  } catch (e) {
    if (!(e instanceof Unreadable)) throw e;
    return refuse("This command was not understood.", e.message);
  }
  if (!steps.length) return refuse("There is no command here.", "Nothing to read.");
  // A step that was not fully understood is never left at "reads" or "changes".
  const read = steps.map(({ says, level, unread }): ShellStep => ({ says: `${says.replace(/[.\s]+$/, "")}.`, level: unread && level !== "danger" ? "unknown" : level, ...(unread && { unread }) }));
  return { steps: read, level: ORDER[Math.max(...read.map((s) => ORDER.indexOf(s.level)))]!, complete: read.every((s) => !s.unread) };
}
