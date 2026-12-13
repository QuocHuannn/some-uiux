"use client";

import { useCallback, useRef, useState } from "react";
import { NodeGraphEditor, hash01, type Graph, type NodeTypeDef, type RunState } from "@/components/ui/some-uiux/node-graph-editor/node-graph-editor";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Node Graph Editor";

const levelsOf = (seed: string) => Array.from({ length: 28 }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin(hash01(seed) * 9 + i * 0.7)) * (0.55 + 0.45 * hash01(seed + i)));

const NODE_TYPES: NodeTypeDef[] = [
  {
    type: "prompt",
    title: "Prompt",
    outputs: [{ id: "text", label: "Text", type: "TEXT" }],
    widgets: [{ id: "prompt", kind: "text", label: "Prompt", default: "A lighthouse at dusk, oil painting" }],
    duration: 500,
    simulate: ({ params }) => ({ text: { value: String(params.prompt) } }),
  },
  {
    type: "checkpoint",
    title: "Checkpoint",
    outputs: [{ id: "model", label: "Model", type: "MODEL" }],
    widgets: [{ id: "model", kind: "select", label: "Model", options: ["atlas-xl", "atlas-turbo", "quill-2"] }],
    duration: 600,
    simulate: ({ params }) => ({ model: { value: String(params.model) } }),
  },
  {
    type: "llm",
    title: "Language model",
    inputs: [{ id: "prompt", label: "Prompt", type: "TEXT", required: true }],
    outputs: [{ id: "text", label: "Text", type: "TEXT" }],
    widgets: [
      { id: "model", kind: "select", label: "Model", options: ["atlas-5", "atlas-mini-5"] },
      { id: "temperature", kind: "number", label: "Temperature", min: 0, max: 2, step: 0.1, default: 0.7, slider: true },
      { id: "expand", kind: "toggle", label: "Expand the prompt", default: true },
    ],
    preview: { kind: "text" },
    duration: 1100,
    simulate: ({ inputs, params }) => {
      const text = params.expand ? `${inputs.prompt}, volumetric light, soft haze, 35 mm, fine brush detail` : String(inputs.prompt);
      return { text: { value: text, preview: { kind: "text", text } } };
    },
  },
  {
    type: "tts",
    title: "Voice-over",
    inputs: [{ id: "text", label: "Text", type: "TEXT", required: true }],
    outputs: [{ id: "audio", label: "Audio", type: "AUDIO" }],
    widgets: [{ id: "voice", kind: "select", label: "Voice", options: ["Calm", "Bright", "Low"] }],
    preview: { kind: "audio" },
    duration: 900,
    simulate: ({ inputs, params }) => ({ audio: { value: `audio:${params.voice}:${inputs.text}`, preview: { kind: "audio", levels: levelsOf(`${params.voice}${inputs.text}`) } } }),
  },
  {
    type: "image",
    title: "Image generator",
    inputs: [
      { id: "prompt", label: "Prompt", type: "TEXT", required: true },
      { id: "model", label: "Model", type: "MODEL", required: true },
    ],
    outputs: [
      { id: "image", label: "Image", type: "IMAGE" },
      { id: "latent", label: "Latent", type: "LATENT" },
    ],
    widgets: [
      { id: "seed", kind: "seed", label: "Seed", default: 1234 },
      { id: "steps", kind: "number", label: "Steps", min: 4, max: 44, step: 1, default: 24, slider: true },
    ],
    preview: { kind: "image" },
    duration: 1500,
    simulate: ({ inputs, params }) => {
      const hue = 300 + Math.round(hash01(`${params.seed}`) * 60);
      return { image: { value: { hue, from: `${inputs.prompt}|${inputs.model}|${params.seed}|${params.steps}` }, preview: { kind: "image", hue, caption: `${inputs.model} · ${params.steps} steps` } }, latent: { value: `latent:${params.seed}` } };
    },
  },
  {
    type: "upscale",
    title: "Upscale",
    inputs: [{ id: "image", label: "Image", type: "IMAGE", required: true }],
    outputs: [{ id: "image", label: "Image", type: "IMAGE" }],
    widgets: [{ id: "scale", kind: "select", label: "Scale", options: ["2x", "4x", "8x (needs 24 GB)"] }],
    preview: { kind: "image" },
    duration: 900,
    simulate: ({ inputs, params }) => {
      if (String(params.scale).startsWith("8x")) throw new Error("needs 24 GB");
      const src = inputs.image as { hue: number };
      return { image: { value: { ...src, scale: params.scale }, preview: { kind: "image", hue: src.hue, caption: `${params.scale} · sharpened` } } };
    },
  },
  {
    type: "preview",
    title: "Preview",
    inputs: [{ id: "image", label: "Image", type: "IMAGE", required: true }],
    preview: { kind: "image" },
    duration: 600,
    simulate: ({ inputs }) => {
      const src = inputs.image as { hue: number };
      return { image: { value: src, preview: { kind: "image", hue: src.hue, caption: "Final image" } } };
    },
  },
];

const INITIAL: Graph = {
  nodes: [
    { id: "prompt-1", type: "prompt", x: 0, y: 40, params: { prompt: "A lighthouse at dusk, oil painting" } },
    { id: "ckpt-1", type: "checkpoint", x: 0, y: 290, params: { model: "atlas-xl" } },
    { id: "llm-1", type: "llm", x: 268, y: 40, params: { model: "atlas-5", temperature: 0.7, expand: true } },
    { id: "tts-1", type: "tts", x: 268, y: 440, params: { voice: "Calm" } },
    { id: "image-1", type: "image", x: 536, y: 40, params: { seed: 1234, steps: 24 } },
    { id: "up-1", type: "upscale", x: 804, y: 40, params: { scale: "2x" } },
    { id: "preview-1", type: "preview", x: 804, y: 380, params: {} },
  ],
  edges: [
    { id: "e1", from: "prompt-1", fromPort: "text", to: "llm-1", toPort: "prompt" },
    { id: "e2", from: "llm-1", fromPort: "text", to: "image-1", toPort: "prompt" },
    { id: "e3", from: "llm-1", fromPort: "text", to: "tts-1", toPort: "text" },
    { id: "e4", from: "ckpt-1", fromPort: "model", to: "image-1", toPort: "model" },
    { id: "e5", from: "image-1", fromPort: "image", to: "up-1", toPort: "image" },
    { id: "e6", from: "up-1", fromPort: "image", to: "preview-1", toPort: "image" },
  ],
};

const HINT = "Press Run. Change the seed and run again: only what depends on it re-runs, the rest says cached. Set Upscale to 8x to see an error and the skipped node after it.";

export default function NodeGraphEditorExample() {
  const states = useRef<Record<string, RunState>>({});
  const [line, setLine] = useState<string | null>(null);
  const onState = useCallback((id: string, state: RunState) => {
    states.current[id] = state;
    const all = Object.values(states.current);
    const n = (s: RunState) => all.filter((x) => x === s).length;
    setLine(`run: ${n("done")} done, ${n("cached")} cached, ${n("error")} error, ${n("skipped")} skipped`);
  }, []);
  return (
    <>
      {/* Tall enough on a desktop for the fitted graph to sit at 1:1 (labels and port targets at their designed size) and
          clear of the Add node menu. */}
      <div className="h-[600px] md:h-[800px]">
        <NodeGraphEditor nodeTypes={NODE_TYPES} defaultValue={INITIAL} label="Node graph" className="border-0" onRunStateChange={onState} />
      </div>
      <ExamplePanel>
        <code className="block min-w-0 truncate font-mono text-[13px] text-muted-foreground">{line ?? HINT}</code>
      </ExamplePanel>
    </>
  );
}
