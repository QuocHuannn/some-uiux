/** @registry part-of="agent-cli-core" */
/**
 * The themes. Each preset is a token set (colours, corners) plus a skin: where things sit and which glyphs and words
 * they use. One set of parts reads the skin, so your own theme is a skin here and a token block with the same names.
 */

export type AgentCliPreset = "neutral" | "plum" | "mono" | "tide" | "ember";

export const PRESETS: AgentCliPreset[] = ["neutral", "plum", "mono", "tide", "ember"];

/** The name each theme goes by in a picker. */
export const PRESET_LABELS: Record<AgentCliPreset, string> = { neutral: "Neutral", plum: "Plum", mono: "Mono", tide: "Tide", ember: "Ember" };

export interface Skin {
  /** bar: a tinted one-line bar; legend: a mark beside three lines, or a framed welcome box with the name in its top
   * edge; card: a glyph, the name and version, the folder and the access line; wordmark: a block-letter wordmark
   * centred over the folder and version; panel: a rounded box with the name centred in its edge, the model and folder
   * beside the toolsets. */
  header: "bar" | "legend" | "card" | "wordmark" | "panel";
  /** row: a full-width tinted row; plain: the glyph and the text; rail: a tinted row with an accent edge. */
  user: "row" | "plain" | "rail";
  /** call: Name(args) with the result on a hooked line; exec: a bold verb and the target on one line; plain: a dot,
   * the name and the target; icon: a quiet row with an icon per tool, or a tinted panel when it has output; block: a
   * full-width tinted block, its tint by state. */
  tool: "call" | "exec" | "plain" | "icon" | "block";
  /** Before a tool row, coloured by state; empty for the neutral dot. */
  bullet: string;
  /** Before a tool's result line. */
  result: string;
  /** Before the agent's own text; null for none, "" for the neutral dot. */
  say: string | null;
  /** Before a finished thought. */
  thought: string;
  /** The prompt glyph in the input and the echo. */
  prompt: string;
  /** rules: a line above and below; surface: a tinted band with no border; box: a bordered box; rail: a tinted band
   * with an accent edge, and the mode and model on a line under the text. */
  input: "rules" | "surface" | "box" | "rail";
  /** The model and mode sit in the input's bottom edge. */
  inputLegend: boolean;
  /** Where the slash menu opens: a floating box over the input, or a list in line above or below it. */
  menu: "popup" | "above" | "below";
  /** The highlighted menu row carries the pointer. */
  menuPointer: boolean;
  /** frame: a box with the title in its edge; gutter: an edge line at the left; box: a bordered panel; chips: a tinted
   * panel with an accent edge and the choices as chips in a footer. */
  permission: "frame" | "gutter" | "box" | "chips";
  /** A box permission leads with the theme's question, in the warning colour, over the title. */
  boxQuestion?: boolean;
  /** Choices read as radios: (●) and (○). */
  radios: boolean;
  /** The highlighted choice's pointer. */
  pointer: string;
  /** framed: a box of numbered, tinted rows; box: framed with a header row; text: coloured text only. */
  diff: "framed" | "box" | "text";
  /** line: hints left, segments right; lead: segments left (the model, context, time and folder), hints
   * right; plain: segments only, from the left, with the hints on a row under them; stack: segments right, then the
   * hints (the mode line) on a row of their own. */
  status: "line" | "lead" | "plain" | "stack";
  /** The mode leads the status line with this glyph, coloured, instead of sitting with the segments. */
  modeGlyph?: string;
  spinner: readonly string[];
  todo: readonly [pending: string, active: string, done: string];
  words: {
    thinking: (s: string) => string;
    thought: (s: string) => string;
    /** The busy line. */
    working: string;
    /** Muted text after the busy line; `s` is the time so far. */
    workingHint: (s: string) => string;
    todos: string;
    question: (tool: string) => string;
    choices: (tool: string) => [string, string, string];
    /** The keys under a permission prompt. */
    permissionHint: string;
    hints: string;
    /** The input's placeholder when none is passed; `agent` is who is running. */
    placeholder?: (agent: string) => string;
    /** A finished diff's one line summary. */
    changed: (path: string, added: number, removed: number) => string;
  };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const isShell = (tool: string) => /^(bash|shell|run|exec)$/i.test(tool);

const BASE_WORDS: Skin["words"] = {
  thinking: (s) => `Thinking ${s}`,
  thought: (s) => `Thought for ${s}`,
  working: "Working",
  workingHint: (s) => s,
  todos: "Plan",
  question: () => "Go ahead?",
  choices: (tool) => ["Allow once", `Allow ${tool || "this tool"} for the rest of the session`, "Deny, and say what to do instead"],
  permissionHint: "1-3 pick · ↑↓ move · enter choose · esc deny",
  hints: "enter send · / commands",
  changed: (path, a, r) => `${path}: ${plural(a, "line", "lines")} added, ${r} removed`,
};

export const SKINS: Record<AgentCliPreset, Skin> = {
  neutral: {
    header: "bar",
    user: "row",
    tool: "plain",
    bullet: "",
    result: "└",
    say: "",
    thought: "∴",
    prompt: "›",
    input: "box",
    inputLegend: false,
    menu: "popup",
    menuPointer: false,
    permission: "box",
    radios: false,
    pointer: "›",
    diff: "box",
    status: "line",
    spinner: ["◜", "◠", "◝", "◞", "◡", "◟"],
    todo: ["○", "◔", "●"],
    words: BASE_WORDS,
  },
  // Plum: a framed opening, Name(args) calls with the result on a rounded hook, a framed prompt, the input boxed
  // with the model in its edge, and a mode line under the status.
  plum: {
    header: "legend",
    user: "row",
    tool: "call",
    bullet: "●",
    result: "╰",
    say: "•",
    thought: "∴",
    prompt: "▸",
    input: "box",
    inputLegend: true,
    menu: "below",
    menuPointer: true,
    permission: "frame",
    radios: false,
    pointer: "▸",
    diff: "framed",
    status: "stack",
    modeGlyph: "▸▸",
    spinner: ["◐", "◓", "◑", "◒"],
    todo: ["◇", "◈", "◆"],
    words: {
      ...BASE_WORDS,
      thinking: (s) => `Mulling it over (${s})`,
      thought: (s) => `Thought it through in ${s}`,
      working: "On it…",
      workingHint: (s) => `${s} · esc stops it`,
      todos: "Steps",
      question: (tool) => (isShell(tool) ? "Run this?" : "Make this change?"),
      choices: (tool) => ["Yes", `Yes, and don't ask again for ${tool || "this tool"}`, "No, I'll say what to do"],
      permissionHint: "enter picks · esc says no",
      hints: "? shortcuts · / commands",
      placeholder: () => "Describe the change, or / for commands",
      changed: (path, a, r) => `${path} changed: ${plural(a, "line", "lines")} in, ${plural(r, "line", "lines")} out`,
    },
  },
  // Mono: greyscale only. A card opening, bold verbs (Ran, Read, Edited) with the target, output under └, the input
  // on a tinted band, and the prompt as radios behind an edge line.
  mono: {
    header: "card",
    user: "plain",
    tool: "exec",
    bullet: "▪",
    result: "└",
    say: null,
    thought: "▪",
    prompt: "»",
    input: "surface",
    inputLegend: false,
    menu: "above",
    menuPointer: true,
    permission: "gutter",
    radios: true,
    pointer: "»",
    diff: "text",
    status: "plain",
    spinner: ["▖", "▘", "▝", "▗"],
    todo: ["□", "▣", "■"],
    words: {
      ...BASE_WORDS,
      thinking: (s) => `thinking · ${s}`,
      thought: (s) => `thought · ${s}`,
      working: "working",
      workingHint: (s) => `${s} · esc to interrupt`,
      todos: "plan",
      question: (tool) => (isShell(tool) ? "Run it?" : `Allow ${tool || "the tool"} to write?`),
      choices: (tool) => ["Yes, once", `Yes, ${tool || "this tool"} may go on without asking`, "No, and here is what to do"],
      permissionHint: "1-3 pick · enter confirm · esc no",
      hints: "/ commands · ↑ history · ctrl+c quit",
      placeholder: () => "What should we work on?",
      changed: (path, a, r) => `${path} +${a} -${r}`,
    },
  },
  // Tide: a block-letter wordmark to open, user lines on an accent rail, quiet tool rows with an icon each (a tinted
  // panel once they print), and the permission choices as chips.
  tide: {
    header: "wordmark",
    user: "rail",
    tool: "icon",
    bullet: "",
    result: "",
    say: null,
    thought: "≈",
    prompt: "",
    input: "rail",
    inputLegend: false,
    menu: "popup",
    menuPointer: false,
    permission: "chips",
    radios: false,
    pointer: "▸",
    diff: "box",
    status: "line",
    spinner: ["⠁", "⠂", "⠄", "⡀", "⢀", "⠠", "⠐", "⠈"],
    todo: ["○", "◉", "✓"],
    words: {
      ...BASE_WORDS,
      thought: (s) => `Thought ${s}`,
      todos: "Checklist",
      question: () => "Needs your OK",
      choices: () => ["Once", "Always", "Never"],
      permissionHint: "← → choose · enter confirm",
      hints: "tab modes · ctrl+k commands",
      placeholder: () => "Ask, plan or build…",
      changed: (path, a, r) => `${path}  +${a} -${r}`,
    },
  },
  // Ember: a rounded panel of toolsets to open, tool calls as full-width blocks tinted by state, a boxed prompt that
  // leads with the warning, and a run line (model, context, time) leading the status.
  ember: {
    header: "panel",
    user: "plain",
    tool: "block",
    bullet: "",
    result: "",
    say: null,
    thought: "▹",
    prompt: "❯",
    input: "rules",
    inputLegend: false,
    menu: "below",
    menuPointer: false,
    permission: "box",
    boxQuestion: true,
    radios: false,
    pointer: "❯",
    diff: "framed",
    status: "lead",
    spinner: ["·", "∙", "•", "●", "•", "∙"],
    todo: ["[ ]", "[~]", "[✓]"],
    words: {
      ...BASE_WORDS,
      thinking: (s) => `thinking… ${s}`,
      thought: (s) => `Thought for ${s}`,
      working: "warming up…",
      workingHint: (s) => `· ${s}`,
      todos: "To do",
      question: (tool) => (isShell(tool) ? "! Command needs approval" : "! Change needs approval"),
      choices: () => ["Allow this once", "Allow for this session", "Refuse"],
      permissionHint: "↑/↓ move · enter confirm · 1-3 pick · esc refuse",
      hints: "/ commands · @ files · ! shell",
      changed: (path, a, r) => `${path}  +${a} -${r}`,
    },
  },
};

/** What an exec-style row says for a tool: "Ran", "Read", "Edited"; anything else is "Called Tool(args)". */
export function toolVerb(tool: string): { verb: string; called: boolean } {
  const t = tool.toLowerCase();
  if (isShell(t)) return { verb: "Ran", called: false };
  if (t === "read" || t === "view" || t === "open") return { verb: "Read", called: false };
  if (t === "edit" || t === "update" || t === "patch" || t === "multiedit") return { verb: "Edited", called: false };
  if (t === "write" || t === "create") return { verb: "Wrote", called: false };
  if (t === "search" || t === "grep" || t === "glob" || t === "find" || t === "list") return { verb: "Searched", called: false };
  if (t === "fetch" || t === "webfetch") return { verb: "Fetched", called: false };
  return { verb: "Called", called: true };
}

/*
 * Tokens per theme, light and dark. The neutral theme follows the site; the others set colours of their own.
 * arg: a tool's arguments or target; say: the agent's text; dim: rules, brackets and line numbers; ask: a permission
 * prompt's edge; menu: the highlighted slash command; model and cwd: the status line's own colours; cmd and op: a
 * shell command's words and operators; tool-run/ok/err: a tool block's tint by state; badge-fg: text on an accent chip.
 */
export const TOKENS = `
[data-slot="agent-cli"]{--cli-bg:var(--card);--cli-fg:var(--card-foreground);--cli-say:var(--cli-fg);--cli-muted:var(--muted-foreground);--cli-dim:var(--muted-foreground);--cli-border:var(--border);--cli-head:color-mix(in oklab,var(--muted) 45%,var(--card));--cli-accent:var(--foreground);--cli-arg:var(--cli-muted);--cli-user:color-mix(in oklab,var(--muted) 70%,var(--card));--cli-user-fg:var(--cli-fg);--cli-panel:color-mix(in oklab,var(--muted) 40%,var(--card));--cli-input-bg:transparent;--cli-input-border:var(--border);--cli-frame:var(--border);--cli-ask:var(--cli-warn);--cli-menu:var(--cli-accent);--cli-model:var(--cli-muted);--cli-cwd:var(--cli-muted);--cli-cmd:var(--cli-fg);--cli-op:var(--cli-muted);--cli-radius:14px;--cli-input-radius:10px;--cli-dot:9999px;--cli-ok:oklch(0.52 0.13 155);--cli-err:oklch(0.55 0.19 25);--cli-warn:oklch(0.56 0.12 70);--cli-add:oklch(0.5 0.13 150);--cli-del:oklch(0.53 0.18 25);--cli-add-bg:color-mix(in oklab,oklch(0.7 0.16 150) 14%,transparent);--cli-del-bg:color-mix(in oklab,oklch(0.68 0.18 25) 13%,transparent);--cli-hunk:var(--cli-muted);--cli-sel:color-mix(in oklab,var(--cli-accent) 12%,transparent);--cli-badge-fg:var(--background)}
.dark [data-slot="agent-cli"]{--cli-ok:oklch(0.76 0.13 155);--cli-err:oklch(0.72 0.16 25);--cli-warn:oklch(0.8 0.13 80);--cli-add:oklch(0.78 0.13 150);--cli-del:oklch(0.74 0.15 25);--cli-add-bg:color-mix(in oklab,oklch(0.7 0.16 150) 16%,transparent);--cli-del-bg:color-mix(in oklab,oklch(0.68 0.18 25) 16%,transparent)}
[data-slot="agent-cli"][data-preset="plum"]{--cli-bg:#fdfbfe;--cli-fg:#2b2233;--cli-say:#2b2233;--cli-muted:#6c6276;--cli-dim:#706778;--cli-border:#e8e1ee;--cli-head:#fdfbfe;--cli-accent:#8a3f8f;--cli-frame:#b886bb;--cli-arg:#1f6f86;--cli-user:#f1ebf4;--cli-user-fg:#231b2a;--cli-panel:#f7f2f9;--cli-input-border:#c3b5cc;--cli-input-bg:#fdfbfe;--cli-ask:#8a3f8f;--cli-menu:#8a3f8f;--cli-model:#6c6276;--cli-radius:10px;--cli-input-radius:6px;--cli-ok:#2d764e;--cli-err:#b8344d;--cli-warn:#905f10;--cli-add:#2d764e;--cli-del:#b8344d;--cli-add-bg:rgba(45,122,79,.17);--cli-del-bg:rgba(184,52,77,.13);--cli-sel:rgba(138,63,143,.09);--cli-badge-fg:#ffffff}
.dark [data-slot="agent-cli"][data-preset="plum"]{--cli-bg:#1b1620;--cli-fg:#ebe2f0;--cli-say:#ebe2f0;--cli-muted:#a497ad;--cli-dim:#978da0;--cli-border:#30283a;--cli-head:#1b1620;--cli-accent:#d9a2dd;--cli-frame:#8c5d92;--cli-arg:#86d1e3;--cli-user:#2c2434;--cli-user-fg:#f7f0fb;--cli-panel:#221c29;--cli-input-border:#5a4c66;--cli-input-bg:#1b1620;--cli-ask:#d9a2dd;--cli-menu:#e6b8e9;--cli-model:#a497ad;--cli-ok:#6fcf97;--cli-err:#f28b9f;--cli-warn:#e7c27a;--cli-add:#6fcf97;--cli-del:#f28b9f;--cli-add-bg:rgba(111,207,151,.16);--cli-del-bg:rgba(242,139,159,.15);--cli-sel:rgba(217,162,221,.12);--cli-badge-fg:#1b1620}
[data-slot="agent-cli"][data-preset="mono"]{--cli-bg:#fafafa;--cli-fg:#171717;--cli-say:#262626;--cli-muted:#5c5c5c;--cli-dim:#6a6a6a;--cli-border:#dcdcdc;--cli-head:#fafafa;--cli-accent:#171717;--cli-frame:#bdbdbd;--cli-arg:#404040;--cli-user:transparent;--cli-user-fg:#171717;--cli-panel:#f0f0f0;--cli-input-border:transparent;--cli-input-bg:#ededed;--cli-ask:#5c5c5c;--cli-menu:#171717;--cli-model:#404040;--cli-cwd:#5c5c5c;--cli-cmd:#171717;--cli-op:#6a6a6a;--cli-radius:4px;--cli-input-radius:0px;--cli-dot:0px;--cli-ok:#2a7845;--cli-err:#b42a2a;--cli-warn:#7c6200;--cli-add:#2a7845;--cli-del:#b42a2a;--cli-hunk:#5c5c5c;--cli-sel:transparent;--cli-badge-fg:#fafafa}
.dark [data-slot="agent-cli"][data-preset="mono"]{--cli-bg:#111111;--cli-fg:#e8e8e8;--cli-say:#d4d4d4;--cli-muted:#9a9a9a;--cli-dim:#8b8b8b;--cli-border:#2a2a2a;--cli-head:#111111;--cli-accent:#ffffff;--cli-frame:#4a4a4a;--cli-arg:#c4c4c4;--cli-user-fg:#f2f2f2;--cli-panel:#1c1c1c;--cli-input-bg:#222222;--cli-ask:#9a9a9a;--cli-menu:#ffffff;--cli-model:#c4c4c4;--cli-cwd:#9a9a9a;--cli-cmd:#ffffff;--cli-op:#8a8a8a;--cli-ok:#7ccf98;--cli-err:#ff8a8a;--cli-warn:#e6cf6e;--cli-add:#7ccf98;--cli-del:#ff8a8a;--cli-hunk:#9a9a9a;--cli-badge-fg:#111111}
[data-slot="agent-cli"][data-preset="tide"]{--cli-bg:#fbfdfd;--cli-fg:#122a2c;--cli-say:#122a2c;--cli-muted:#576f72;--cli-dim:#586e70;--cli-border:#d3e3e3;--cli-head:#f3f9f9;--cli-accent:#0b7470;--cli-frame:#a9c6c6;--cli-arg:#2a62a8;--cli-user:#eef6f6;--cli-user-fg:#122a2c;--cli-panel:#f0f7f7;--cli-input-border:#0b7470;--cli-input-bg:#eef6f6;--cli-ask:#0b7470;--cli-menu:#0b7470;--cli-model:#587073;--cli-cwd:#587073;--cli-radius:6px;--cli-input-radius:0px;--cli-dot:0px;--cli-ok:#1f784c;--cli-err:#bf3345;--cli-warn:#8f6002;--cli-add:#176b52;--cli-del:#b0344a;--cli-add-bg:#d9efe6;--cli-del-bg:#f6dde1;--cli-hunk:#587073;--cli-sel:#e3f0f0;--cli-badge-fg:#ffffff}
.dark [data-slot="agent-cli"][data-preset="tide"]{--cli-bg:#0b1517;--cli-fg:#e2f0ef;--cli-say:#e2f0ef;--cli-muted:#8aa3a4;--cli-dim:#7e9395;--cli-border:#22363a;--cli-head:#101d20;--cli-accent:#62d6cb;--cli-frame:#35505a;--cli-arg:#93bdf5;--cli-user:#101d20;--cli-user-fg:#e2f0ef;--cli-panel:#101d20;--cli-input-border:#62d6cb;--cli-input-bg:#101d20;--cli-ask:#62d6cb;--cli-menu:#62d6cb;--cli-model:#8aa3a4;--cli-cwd:#8aa3a4;--cli-ok:#6fd39b;--cli-err:#f08a95;--cli-warn:#ebc26e;--cli-add:#6fd3b7;--cli-del:#f08a95;--cli-add-bg:#173229;--cli-del-bg:#38202a;--cli-hunk:#8aa3a4;--cli-sel:#16282c;--cli-badge-fg:#0b1517}
[data-slot="agent-cli"][data-preset="ember"]{--cli-bg:#fffaf8;--cli-fg:#2d1b16;--cli-say:#2d1b16;--cli-muted:#7a5a50;--cli-dim:#74605a;--cli-border:#efdcd5;--cli-head:#fffaf8;--cli-accent:#b8321f;--cli-frame:#d98a76;--cli-arg:#8a3d12;--cli-user:transparent;--cli-user-fg:#a32c1b;--cli-panel:#fcefea;--cli-input-border:#d98a76;--cli-input-bg:transparent;--cli-ask:#b8321f;--cli-menu:#b8321f;--cli-model:#9b3a1a;--cli-cwd:#7a5a50;--cli-prompt:#b8321f;--cli-radius:8px;--cli-input-radius:4px;--cli-ok:#2f7239;--cli-err:#b4231f;--cli-warn:#9d500a;--cli-add:#2f7239;--cli-del:#b4231f;--cli-add-bg:#e2f3e2;--cli-del-bg:#f9e0dc;--cli-hunk:#7a5a50;--cli-sel:#f7e2da;--cli-tool-run:#f8ece7;--cli-tool-ok:#e9f3e8;--cli-tool-err:#f8e1dd;--cli-badge-fg:#ffffff}
.dark [data-slot="agent-cli"][data-preset="ember"]{--cli-bg:#17100e;--cli-fg:#f5e6df;--cli-say:#f5e6df;--cli-muted:#b38f84;--cli-dim:#a08a84;--cli-border:#33231f;--cli-head:#17100e;--cli-accent:#ff7a5c;--cli-frame:#a34a36;--cli-arg:#f2b48f;--cli-user-fg:#ff9a80;--cli-panel:#211613;--cli-input-border:#6b4a42;--cli-ask:#ff7a5c;--cli-menu:#ffb199;--cli-model:#ffb199;--cli-cwd:#b38f84;--cli-prompt:#ff7a5c;--cli-ok:#86c991;--cli-err:#ff7b72;--cli-warn:#f2a65a;--cli-add:#86c991;--cli-del:#ff8f86;--cli-add-bg:rgba(134,201,145,.13);--cli-del-bg:rgba(255,143,134,.13);--cli-hunk:#b38f84;--cli-sel:#35201b;--cli-tool-run:#241815;--cli-tool-ok:#1b261b;--cli-tool-err:#3a1b18;--cli-badge-fg:#17100e}
`;
