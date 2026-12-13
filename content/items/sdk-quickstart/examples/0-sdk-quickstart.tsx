"use client";

import { SdkQuickstart } from "@/components/ui/some-uiux/sdk-quickstart/sdk-quickstart";

export const title = "SDK quickstart";
export const flush = true;

const TS = `import { Corvalyn } from "@corvalyn/sdk";

const corvalyn = new Corvalyn({ apiKey: process.env.CORVALYN_API_KEY });

const run = await corvalyn.agents.run("support-triage", {
  input: "My invoice for November shows two charges.",
});

console.log(run.status, run.output);
console.log(\`\${run.usage.tokens} tokens · $\${run.usage.cost}\`);`;

const PY = `import os
from corvalyn import Corvalyn

corvalyn = Corvalyn(api_key=os.environ["CORVALYN_API_KEY"])

run = corvalyn.agents.run(
    "support-triage",
    input="My invoice for November shows two charges.",
)

print(run.status, run.output)
print(f"{run.usage.tokens} tokens · \${run.usage.cost}")`;

const CURL = `curl https://api.example.com/v1/agents/support-triage/runs \\
  -H "Authorization: Bearer $CORVALYN_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"input": "My invoice for November shows two charges."}'`;

const OUTPUT = `▸ run_8f3k2q started · agent support-triage
  ✓ lookup_invoice(customer="cus_41x9")       212 ms
  ✓ compare_charges(month="2026-11")          48 ms
  ✓ draft_reply                               1.9 s
completed The second charge is a pending authorisation; it drops off within 3 days.
1,842 tokens · $0.0061`;

const CURL_OUTPUT = `{
  "id": "run_8f3k2q",
  "status": "completed",
  "output": "The second charge is a pending authorisation; it drops off within 3 days.",
  "usage": { "tokens": 1842, "cost": 0.0061 }
}`;

const PROMPT = `Add the Corvalyn SDK to this project and make a first agent call.

1. Detect the package manager from the lockfile and install @corvalyn/sdk (Python: pip install corvalyn-sdk).
2. Add CORVALYN_API_KEY to .env.local (create it if missing) and make sure .env.local is in .gitignore. Leave the value empty and tell me where to paste my key.
3. Create scripts/corvalyn-hello.ts that runs the "support-triage" agent with a sample input and prints status, output, tokens and cost.
4. Run it once. If it fails with 401, stop and remind me to set the key.
Docs: https://example.com/docs/quickstart`;

export default function SdkQuickstartExample() {
  return (
    <SdkQuickstart
      eyebrow="Developers"
      title="Your first agent call in two minutes"
      lead="Typed SDKs for TypeScript and Python, or plain HTTP. Every run returns its steps, tokens and cost."
      install={[
        { label: "npm", command: "npm install @corvalyn/sdk" },
        { label: "pnpm", command: "pnpm add @corvalyn/sdk" },
        { label: "bun", command: "bun add @corvalyn/sdk" },
        { label: "pip", command: "pip install corvalyn-sdk" },
      ]}
      snippets={[
        { label: "TypeScript", language: "ts", filename: "index.ts", code: TS, output: OUTPUT },
        { label: "Python", language: "python", filename: "main.py", code: PY, output: OUTPUT },
        { label: "cURL", language: "bash", code: CURL, output: CURL_OUTPUT },
      ]}
      agentPrompt={PROMPT}
      action={{ label: "Read the quickstart", href: "#docs/quickstart" }}
      secondaryAction={{ label: "API reference", href: "#docs/api" }}
    />
  );
}
