import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "typewriter-terminal",
  title: "Typewriter Terminal",
  description:
    "A scripted shell session that plays itself: commands type in with a human rhythm and shell colours, then print lines, bars advancing in uneven chunks and tasks whose spinner turns into a tick. The window keeps a fixed height and glides to the newest line, and a bar under it plays, pauses, scrubs (typing runs backward as you drag back) and replays.",
  section: "Components",
  category: "Text Animation",
  usedFor: ["The install section of a CLI or SDK landing page", "A docs quick start that shows what each command prints", "A changelog post showing a new command at work"],
  examples: [
    { title: "Typewriter Terminal", controls: [], registry: ["typewriter-terminal"] },
    { title: "Looping, with a caption", controls: [], registry: ["typewriter-terminal"] },
  ],
  registry: ["typewriter-terminal"],
  props: [
    {
      rows: [
        { name: "script", type: "TerminalCommand[]", description: "The session: { input, output?, cwd?, rest? } per command. cwd switches the directory from that prompt on; rest is how long (s) the screen waits before the next prompt (default 0.8)." },
        { name: "TerminalLine", type: 'string | { text, tone?, after? } | { bar, seconds? } | { task, result?, seconds? }', description: 'One output line. tone is "neutral", "muted", "accent", "success", "warning" or "danger"; the last three add an icon. bar fills over seconds (default 1.6); task spins for seconds (default 0.9), then ticks and shows result.' },
        { name: "title", type: "string", default: '"Terminal"', description: "Name in the title bar." },
        { name: "cwd", type: "string", default: '"~"', description: "Directory shown before the prompt sign; a command's own cwd replaces it from there on." },
        { name: "prompt", type: "string", default: '"❯"', description: "Prompt sign after the directory." },
        { name: "speed", type: "number", default: "1", description: "Pace multiplier. The rhythm of each command is seeded from its text, so it is the same in every replay." },
        { name: "autoPlay", type: 'boolean | "in-view"', default: '"in-view"', description: "Play on mount, once a third of it is on screen, or only on Play." },
        { name: "loop", type: "boolean", default: "false", description: "Rewind and play again after a short rest. It stops looping once someone touches, focuses or types in it." },
        { name: "lines", type: "number", default: "9", description: "Lines the screen shows; older ones slide up out of view." },
        { name: "copy", type: "boolean", default: "true", description: "Show a copy button up top; it puts all commands on the clipboard, newline-separated." },
        { name: "label", type: "string", default: '"Terminal recording"', description: "Name of the figure for assistive tech." },
        { name: "caption", type: "ReactNode", description: "A visible caption under the window." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root figure." },
      ],
    },
  ],
  handles: [
    "Compiles the script once into timings and draws the screen from the session time alone, so a pause, a seek or a replay always shows the same frame",
    "Types each command with pauses to think, quick runs inside words and a beat at spaces and shifted characters, seeded from the command text",
    "Colours commands with the same shell rules and colours as Code Block while they are typed",
    "Fills progress bars in uneven chunks with a percentage, and turns task spinners into a tick with a time",
    "Scrubs directly under the pointer and settles on a command when let go near its tick; arrow, Page, Home and End keys jump between commands",
    "Runs its clock only while playing, on screen and in a visible tab",
  ],
  states: [
    { state: "In view", moves: "The session starts typing", timing: "about 3s a command" },
    { state: "New line", moves: "It rises and fades in; the screen glides up when full", timing: "160ms, spring" },
    { state: "Scrub", moves: "Typing runs backward and forward with the pointer", timing: "direct" },
    { state: "Key jump / Replay", moves: "Time glides to the command or the start", timing: "420ms ease-in-out" },
    { state: "Reduced motion", moves: "Opens on the finished session; Play plays it without glides", timing: "instant" },
  ],
  worksWith: [
    { slug: "code-block", title: "Code Block", note: "Commands set out to copy at a glance." },
    { slug: "agent-cli", title: "Agent CLI", note: "A coding agent's session with tool calls, diffs and permission prompts." },
    { slug: "sdk-quickstart", title: "SDK Quickstart", note: "A full developer section with install, snippet and run." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Assistive tech sees a figure called by label, never the animated screen; instead it gets an ordered list, hidden visually, holding each command with its output. Tone is not carried by colour alone: lines in the success, warning and danger tones carry icons, a finished task shows a tick, and a bar shows its percentage.",
        "The scrubber is a slider whose value is the session time and whose value text names the command (\"Command 2 of 4: kiln add search\"). On the slider, arrows and Page Up or Down hop between commands, Home or End lands on either end of the session, and Space or K toggles playback. Your own play, pause, seek, replay and copy actions are announced politely; playback itself never is.",
      ],
    },
  ],
  whenToUse: ["Showing an install or a CLI flow on a landing page or in docs, where watching it run sells it.", "Two to five short commands with a few lines of output each."],
  whenNotToUse: ["Commands people need to copy right away: use [Code Block](/docs/code-block).", "Live logs from a real process: use [Agent Terminal](/docs/agent-terminal)."],
};

export default meta;
