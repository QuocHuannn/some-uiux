/** @registry part-of="some-uiux-icons" */
import type { ReactNode } from "react";
import { MODEL_SVGS } from "./model-icons.data";

const images = new Map<string, string>();
const COLOURED = /(?:fill|stroke|stop-color)="(?:#|rgb|hsl)/i;

/**
 * A logo SVG as an image that fills its box. A monochrome one is a mask painted in the text colour (so it follows
 * light and dark); a coloured one is a plain image. Never inline markup: the monogram letters would be page text,
 * read into the name of the button or chip around it and counted as its visible label. Decorative (aria-hidden):
 * show the name beside it, or label the control that holds it.
 */
export function svgLogo(svg: string): ReactNode {
  let image = images.get(svg);
  if (!image) images.set(svg, (image = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`));
  if (COLOURED.test(svg)) return <span aria-hidden="true" className="block size-full bg-contain bg-center bg-no-repeat" style={{ backgroundImage: image }} />;
  return (
    <span
      aria-hidden="true"
      className="block size-full bg-current text-foreground"
      style={{ maskImage: image, maskSize: "contain", maskRepeat: "no-repeat", maskPosition: "center" }}
    />
  );
}

/** Model name pattern → provider monogram glyph. */
const RULES: [RegExp, string][] = [
  [/claude|opus|sonnet|haiku|fable|anthropic/i, "claude"],
  [/\bgpt|\bo[1-9]\b|openai|codex|chatgpt/i, "openai"],
  [/gemini|gemma/i, "gemini"],
  [/llama|\bmeta\b/i, "meta"],
  [/mistral|mixtral|codestral|magistral|devstral/i, "mistral"],
  [/deepseek/i, "deepseek"],
  [/qwen|qwq/i, "qwen"],
  [/grok|\bxai\b/i, "grok"],
  [/kimi|moonshot/i, "kimi"],
  [/cohere|command[- ]?r/i, "cohere"],
  [/perplexity|sonar/i, "perplexity"],
  [/glm|zhipu/i, "zhipu"],
  [/minimax|abab/i, "minimax"],
  [/antigravity/i, "antigravity"],
];

/** Provider logo for a model name such as "Sonnet 5.5" or "GPT-5", or null if unknown. Decorative: show the model's name too. */
export function modelIcon(model?: string): ReactNode | null {
  if (!model) return null;
  const hit = RULES.find(([re]) => re.test(model));
  if (!hit) return null;
  const svg = MODEL_SVGS[hit[1]];
  if (!svg) return null;
  return svgLogo(svg);
}
