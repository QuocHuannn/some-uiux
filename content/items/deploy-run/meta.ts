import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "deploy-run",
  title: "Deploy Run",
  description: "One deploy or build run as step cards: finished steps fold into a stack, the running step stays open with a live dither band and its newest log line, a failure shows the end of its log and the agent's fix waiting for approval, and the run ends Live with your URL.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: ["Deploys", "CI builds", "Release pipelines", "Agent fixes", "Run status"],
  examples: [
    { title: "Deploy Run", controls: [], registry: ["deploy-run"] },
    { title: "A failed build with a fix to approve", controls: [], registry: ["deploy-run"] },
  ],
  registry: ["deploy-run"],
  props: [
    {
      rows: [
        { name: "title / meta", type: "ReactNode", default: "required / -", description: "What is being deployed, and one line under it: branch, commit, who started it." },
        { name: "steps", type: "DeployStep[]", default: "required", description: "{ id, name, detail?, status: pending | running | done | failed | skipped, startedAt?, endedAt? } in run order. Finished steps before the open one fold into the stack; the running (else the failed) step is open; the rest wait." },
        { name: "logs", type: "DeployLogLine[]", default: "[]", description: "{ at, text, level?: info | warn | error, step }. The open step shows its newest line; a failure shows the end of its log with the last error line marked. Times read as offsets from the start of the run." },
        { name: "status", type: "\"queued\" | \"running\" | \"done\" | \"failed\" | \"cancelled\"", default: "required", description: "The run as a whole: the badge, the total time, Live in 2m 14s once done." },
        { name: "fix", type: "DeployFix", description: "{ id, title, summary?, patch?, command?, requestedAt, decision?, decidedAt? }. Shown in the failed step as an ApprovalPrompt with the patch or command as its detail." },
        { name: "agent", type: "Actor", default: "Deploy agent", description: "Who proposes the fix (name and mark on the approval)." },
        { name: "onApproveFix / onDeclineFix", type: "(fix) => void", description: "The decision. Set fix.decision from your state; approving usually starts a redeploy with the fix." },
        { name: "onRedeploy", type: "() => void", description: "Shows Redeploy after a failure or a cancel." },
        { name: "onCancel", type: "() => void", description: "Shows Cancel while it runs." },
        { name: "result", type: "ReactNode", description: "Shown on the Live line: a URL, a version." },
        { name: "now", type: "number", default: "wall clock", description: "The clock timers read. The wall clock ticks once a second while running (text only); a replay or a video passes its own." },
        { name: "band", type: "boolean", default: "true", description: "The dither activity band in the running step." },
        { name: "labels", type: "Partial<DeployRunLabels>", default: "English", description: "stepsDone(n), live(time), queued, redeploy, cancel, logTail." },
      ],
    },
  ],
  handles: [
    "Folds finished steps into a compact stack: the latest on top with its time, older ones as edges behind it, every step one press away.",
    "Keeps the running step open with a live dither band, its newest log line with an offset from the start of the run, and a timer that ticks once a second as text.",
    "Turns a failed step into an error card with the end of its log and the line that caused it marked, and waits on the agent's fix in an approval card with the patch or command as its detail.",
    "Shows Redeploy after a failure or a cancel, Cancel while it runs, and Live in 2m 14s with your URL or version once done.",
    "Takes everything from the app (steps, logs, status, the fix) and calls back; it never fetches. A clock prop replays a run at its own pace.",
    "Announces a finished step, a failure and the live run in a polite status, never each log line.",
  ],
  states: [
    { state: "First render", moves: "Nothing. The run paints as given", timing: "none" },
    { state: "Step done", moves: "The finished step takes the top of the stack and the next one rises into the open card", timing: "180ms, ease out" },
    { state: "Stack unfolded", moves: "The finished steps open under it", timing: "180ms, closes in 120ms ease out" },
    { state: "Log line", moves: "The newest line replaces the last one, nothing moves", timing: "none" },
    { state: "Step fails", moves: "The card turns red and the log tail rises in from the cause outward", timing: "180ms ease out, 40ms steps" },
    { state: "Fix decided", moves: "The approval folds into its outcome", timing: "as in Approval Prompt" },
    { state: "Reduced motion", moves: "Everything changes at once and the band holds still", timing: "0ms" },
  ],
  worksWith: [
    { slug: "approval-prompt", title: "Approval Prompt", note: "Installed with it: the agent's fix waits in one." },
    { slug: "dither-field", title: "Dither Field", note: "Installed with it: the live band of the running step." },
    { slug: "agent-terminal", title: "Agent Terminal", note: "The full shell output when one line of log is not enough." },
    { slug: "agent-plan", title: "Agent Plan", note: "The steps an agent intends to take before it runs them." },
  ],
  notes: [],
  whenToUse: ["Showing a deploy or build as it runs, step by step, with the time each step took and what it is printing now.", "Letting a person approve the fix an agent proposes after a failed build, then redeploy, without leaving the run."],
  whenNotToUse: ["The steps an agent intends to take, before it runs them: use [Agent Plan](/docs/agent-plan).", "Every call of a run on one time axis: use [Trace Waterfall](/docs/trace-waterfall).", "The full shell output of an agent: use [Agent Terminal](/docs/agent-terminal)."],
};

export default meta;
