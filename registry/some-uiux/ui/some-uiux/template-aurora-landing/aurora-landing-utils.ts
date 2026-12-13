/** @registry part-of="template-aurora-landing" */

export interface InferenceModel {
  /** The model id in code. */
  id: string;
  name: string;
  /** Precision and context, shown under the name. */
  spec: string;
  /** Best time to first token in ms (the closest region). */
  ttft: number;
  /** Sustained decode, tokens a second. */
  decode: number;
  /** KV cache hit rate, %. */
  cache: number;
  /** Blended price per million tokens, $. */
  price: number;
}

export interface InferenceRegion {
  /** The region header value. */
  id: string;
  name: string;
  /** Milliseconds added over the model's best TTFT. */
  extra: number;
  note: string;
}

export type CodeLang = "ts" | "py" | "curl";

/** Median time to first token for a model pinned to a region. */
export function latencyAt(model: InferenceModel, region: InferenceRegion): number {
  return model.ttft + region.extra;
}

/** The streaming chat request for a model and region, in TypeScript, Python or cURL. */
export function snippet(lang: CodeLang, o: { model: InferenceModel; region: InferenceRegion; apiBase: string; envKey: string; header: string }): string {
  const { model, region, apiBase, envKey, header } = o;
  if (lang === "py")
    return `import os
import requests

stream = requests.post(
    "${apiBase}/chat/completions",
    headers={
        "Authorization": f"Bearer {os.environ['${envKey}']}",
        "${header}": "${region.id}",
    },
    json={
        "model": "${model.id}",
        "stream": True,
        "messages": [{"role": "user", "content": "Draft release notes"}],
    },
    stream=True,
)`;
  if (lang === "curl")
    return `curl ${apiBase}/chat/completions \\
  -H "Authorization: Bearer $${envKey}" \\
  -H "${header}: ${region.id}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "${model.id}",
    "stream": true,
    "messages": [{"role": "user", "content": "Draft release notes"}]
  }'`;
  return `const res = await fetch("${apiBase}/chat/completions", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.${envKey}}\`,
    "${header}": "${region.id}",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: "${model.id}",
    stream: true,
    messages: [{ role: "user", content: "Draft release notes" }],
  }),
});`;
}
