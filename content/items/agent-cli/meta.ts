import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-cli",
  title: "Agent CLI",
  description:
    "A coding agent's terminal session, replayed from a script of run events or shown still from a list: the prompt typed in, thinking, tool calls with folded output and inline diffs, a todo checklist, a numbered permission prompt and the status line, in five themes of its own. Made for people who build tools and plugins for coding agents and want to show them at work.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: [
    "Show your agent plugin or tool inside a session",
    "A product page with the agent at work",
    "Replay a real run from your traces",
    "Docs and changelog demos",
    "Onboarding that walks through one task",
  ],
  examples: [
    { title: "Agent CLI", controls: ["Theme", "Neutral Plum Mono Tide Ember", "Last prompt", "Scripted You answer", "Start over"], registry: ["agent-cli"] },
    { title: "Plum", controls: [], registry: ["agent-cli"] },
    { title: "Mono", controls: [], registry: ["agent-cli"] },
    { title: "Tide", controls: [], registry: ["agent-cli"] },
    { title: "Ember", controls: [], registry: ["agent-cli"] },
    { title: "Still session", controls: ["Theme", "Neutral Plum Mono Tide Ember"], registry: ["agent-cli"] },
    { title: "Mirrored into a run", controls: [], registry: ["agent-cli", "agent-plan"] },
    { title: "One frame", controls: [], registry: ["agent-cli"] },
    { title: "Your own screen", controls: ["Theme", "Neutral Plum Mono Tide Ember"], registry: ["agent-cli"] },
  ],
  registry: ["agent-cli", "agent-cli-core"],
  props: [
    {
      title: "AgentCli",
      rows: [
        {
          name: "steps",
          type: "ScriptStep[]",
          description:
            "The session as { at, event } in ms from the start. Events are run-store events (span.start and span.end for tool calls, task.start and task.end for todos, approval.request for a prompt, with the id of the call it gates) and terminal events: session, prompt, think, say, output, diff, todos, status, approval.pick. sequence() lays them end to end.",
        },
        {
          name: "entries",
          type: "CliEntry[]",
          description:
            'A still session instead of steps: { kind: "user" | "say" | "think" | "note", text } and { kind: "tool", tool, args, state, output, summary, error, result, diff, permission, children }. No timeline, so the replay controls hide.',
        },
        { name: "session", type: "StillSession", description: "For entries: agent, model, cwd, mode, tokens, cost, todos and a waiting permission prompt." },
        { name: "input", type: "string", description: 'What the input holds in a still session. "/lo" shows the slash menu open on it.' },
        {
          name: "preset",
          type: '"neutral" | "plum" | "mono" | "tide" | "ember"',
          default: '"neutral"',
          description: "The theme: layout, glyphs, words and colours. Neutral follows your site's tokens; override any --cli-* variable through style for your own colours.",
        },
        { name: "welcome", type: "CliWelcome", description: "What the theme's opening shows: version, user, org, tips, whatsNew, headline, subhead, commands, servers, skills, provider, branch, logo." },
        { name: "agentMark", type: "ReactNode", default: "a terminal glyph", description: "The small mark beside the agent's name in the neutral header bar." },
        { name: "time / defaultTime", type: 'number / number | "end"', default: "0", description: "Controlled or starting replay time in ms. The same time always draws the same frame." },
        { name: "onTimeChange", type: "(time) => void", description: "Every clock tick and seek." },
        { name: "playing / onPlayingChange", type: "boolean / (playing) => void", default: "false", description: "Controlled playing state." },
        { name: "autoPlay", type: 'boolean | "in-view"', default: "false", description: "Play at mount, or once half of it is on screen. With reduced motion it shows the whole session instead." },
        { name: "speed / defaultSpeed / onSpeedChange", type: "number", default: "1", description: "Replay speed. The controls offer 0.5x, 1x, 2x and 4x." },
        { name: "controls", type: "boolean", default: "true", description: "Play, seek, time and speed under the terminal." },
        { name: "onApprove", type: "(id, choice) => void", description: 'A prompt was answered, by a person or by the script: "once", "session" or "deny".' },
        { name: "onSubmit", type: "(text) => void", description: "A line sent from the input after the replay. Without it, and without onCommand, the input is read only." },
        { name: "onCommand", type: "(name) => void", description: "A command taken from the slash menu. Without it, it goes to onSubmit as /name." },
        { name: "commands", type: "{ name, description }[]", default: "DEFAULT_COMMANDS", description: "The slash menu: yours, with the defaults spread in if you want them." },
        {
          name: "statusSegments",
          type: "StatusSegment[] | (view, defaults) => StatusSegment[]",
          default: "model, tokens, cost, mode",
          description: "The status line: { id, label, tone, badge, wide }. The function form adds yours to the session's own.",
        },
        { name: "renderResult", type: "(tool: ToolView) => ReactNode", description: "Your own view under a replayed tool call, from the span's input and output (tool.input, tool.data)." },
        { name: "modes / onModeChange", type: "string[] / (mode) => void", description: "Shift+Tab in the input cycles the mode shown in the status line." },
        { name: "run", type: "AgentRun", description: "Mirror the replay into a run, so a plan, a trace or an approvals list beside it follows the session. A seek back resets it." },
        { name: "collapseAfter", type: "number", default: "4", description: "Lines of tool output before +N lines." },
        { name: "height", type: 'number | "auto"', default: "440", description: 'Transcript height in px: it scrolls and follows the newest line unless you scroll up. "auto" fits the transcript.' },
        { name: "placeholder", type: "string", default: "the theme's own", description: 'The input\'s placeholder. Each theme has its own, else "Ask, or / for commands".' },
      ],
    },
    {
      title: "Parts",
      rows: [
        { name: "CliFrame", type: "preset, agent, model, cwd, mark, meta, welcome, time", description: "The surface and the theme's header. Every part inside follows its preset." },
        { name: "CliHeader", type: "preset, agent, model, cwd, mark, meta, …CliWelcome", description: "The theme's opening alone: NeutralHeader, PlumHeader, MonoHeader, TideHeader or EmberHeader." },
        { name: "CliMessage", type: 'role: "user" | "agent" | "note", text, streaming, tone', description: "A line of the conversation. Backticks in agent text mark code." },
        { name: "CliThinking / CliWorking", type: "elapsed, done, text", description: "The thinking line, then how long it thought; the busy line while a turn runs." },
        {
          name: "CliToolCall",
          type: "tool, args, state, output, streaming, summary, error, result, diff, permission, collapseAfter, children",
          description: 'One tool call in the theme\'s grammar. state is "waiting", "running", "done", "failed" or "denied"; children are nested calls.',
        },
        { name: "CliDiff", type: "path, before + after | patch | diff, maxRows", description: "A change as numbered rows, added and removed, with the changed words marked." },
        { name: "CliTodos", type: "items, title", description: "The plan as a checklist in the theme's glyphs, with done of total." },
        { name: "CliPermission", type: "id, tool, title, detail, pressed, onPick, autoFocus", description: "The numbered prompt: allow once, allow for the session, deny." },
        { name: "CliPrompt", type: "value, onSubmit, onCommand, commands, placeholder, model, mode, modes, onModeChange", description: "The input with the theme's slash menu." },
        { name: "CliStatus", type: "segments, hints, statusLines, aside", description: "The status line under the input." },
        { name: "BlockWordmark / PixelMark / EmberMark", type: "text (BlockWordmark), scale, className", description: "The marks the tide, plum and ember openings draw, for a logo slot or on their own." },
      ],
    },
  ],
  handles: [
    "Replays a coding agent's terminal session from a script of run events: the prompt typed in, thinking with its time, tool calls with their output folded, inline diffs, a todo checklist and the status line.",
    "Plays, pauses, seeks and changes speed on a virtual clock. Every frame comes from the time alone, so a paused, sought or captured frame is always the same.",
    "Stops at a permission prompt nobody answered until someone picks 1, 2 or 3. Allow for the session skips the next prompt for that tool; Deny ends the script there.",
    "Draws the same session in five themes: Neutral follows your site, and Plum, Mono, Tide and Ember each bring their own opening, glyphs, words and colours, in light and dark.",
    "Mirrors what it has played into an AgentRun, so a plan, a trace or an approvals list beside it follows the same session.",
    "Shows a still session from a plain list of entries, with your own result views, slash commands and status segments, and no replay controls.",
  ],
  states: [
    { state: "First render", moves: "The frame at defaultTime; nothing plays until play, autoPlay or a time you pass", timing: "none" },
    { state: "Replaying", moves: "Prompts type in, answers and output stream, a diff reveals line by line, spinners step", timing: "the script's own durations, at the chosen speed" },
    { state: "Waiting for an answer", moves: "The prompt replaces the input; the clock holds at it", timing: "none" },
    { state: "Answered", moves: "The choice shows on the tool call and the replay goes on", timing: "none" },
    { state: "Denied", moves: "The tool call reads Denied, not run, and the script stops there", timing: "none" },
    { state: "Ended", moves: "Play turns into Replay; with onSubmit the input takes your own text", timing: "none" },
    { state: "Reduced motion", moves: "autoPlay shows the whole session at once instead of playing it", timing: "0ms" },
  ],
  worksWith: [
    { slug: "agent-plan", title: "Agent Plan", note: "Reads the mirrored run: the session's todos as plan steps, ticking off as the replay goes." },
    { slug: "approval-prompt", title: "Approval Prompt", note: "The same permission requests, read from the mirrored run, as cards in your own app." },
    { slug: "trace-waterfall", title: "Trace Waterfall", note: "The tool calls of the mirrored run as bars over time." },
    { slug: "reviewable-diff", title: "Reviewable Diff", note: "The full change, line by line, for an edit the session made." },
  ],
  notes: [
    {
      title: "Themes",
      paragraphs: [
        "Neutral is a header bar and a boxed input in your site's own colours. Plum opens on a pixel fruit or a framed welcome box and prints calls as Name(args) with the result on a hooked line. Mono is greyscale: bold verbs (Ran, Read, Edited), output under └ and the prompt as radios. Tide opens on the agent's name in block letters and puts the user and the input on an accent rail. Ember opens on a panel of toolsets and draws each tool call as a block tinted by its state.",
        "The themes are invented: no name, mark, colour or line of text in them belongs to a real product. Each is a skin (glyphs, words and where things sit) plus a block of --cli-* tokens, both in agent-cli-skins.ts, so your own theme is one more entry there.",
      ],
    },
    {
      title: "Scripts",
      paragraphs: [
        "A script mixes run-store events with the terminal's own. A tool call is a span: span.start from the agent to the tool (its summary is the target), output and diff events while it runs, span.end with a summary or an error. A permission prompt is an approval.request with the span's id; approval.pick answers it after a pause, or leave it out and the replay waits for the person watching.",
        "sequence() places each step a short gap after the previous one ends, so you write the session in order and only set gap or at where the rhythm matters.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "A polite live region reads finished answers, tool calls as they end and a prompt that needs you, never single characters of typing or streaming. Reduced motion shows the whole session at once when it would autoplay.",
        "The permission prompt is a listbox: 1, 2 and 3 (or y, a and n) pick, the arrows or j and k move, Enter or Space picks the highlighted choice and Escape denies. It takes focus only when focus was already inside the session.",
        "The input is a combobox for the slash menu: the arrows move, Enter or Tab take a command, Escape closes the menu. The transcript is a focusable scroll region; each sent prompt starts with \"You:\" for screen readers, and todos read their state after the title.",
        "Play, seek and speed are a button, a slider and a radio group, all on the keyboard. Spinners step with the replay clock, so pausing stops them.",
      ],
    },
  ],
  whenToUse: [
    "Showing a coding agent at work on a product or docs page: a whole terminal session replayed from a script, with its prompts, tool calls, diffs and permission prompts.",
    "Replaying a recorded run from your own traces, frame by frame, for a review, a bug report or a capture.",
  ],
  whenNotToUse: [
    "Live shell commands in your app that a person approves: use [Command Fold](/docs/command-fold) or [Approval Prompt](/docs/approval-prompt).",
    "One tool call with its arguments and result: use [Tool Call Card](/docs/tool-call-card).",
    "Reviewing one file's change line by line: use [Reviewable Diff](/docs/reviewable-diff).",
  ],
};

export default meta;
