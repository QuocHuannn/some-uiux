/** @registry part-of="skills-library" */
// Original some-uiux code. The SKILL.md shape (YAML frontmatter with name and description, then markdown) follows the
// open agent-skills format; the parse rules are ours.

export type SkillSource = "built-in" | "team" | "personal";
export type SkillInvocation = "auto" | "manual";

export interface SkillFile {
  path: string;
  /** Formatted: "4 KB". */
  size?: string;
}

export interface Skill {
  id: string;
  /** The skill's name as the agent calls it: lowercase words and hyphens, "release-notes". */
  name: string;
  /** One or two sentences: what it does and when the agent should use it. */
  description: string;
  source: SkillSource;
  enabled: boolean;
  /** "auto": the agent picks it when it fits. "manual": only when someone types /name. Default "auto". */
  invocation?: SkillInvocation;
  category?: string;
  author?: string;
  version?: string;
  /** Formatted: "3 Dec". */
  updatedAt?: string;
  /** Scripts and references that ship with it, besides SKILL.md. */
  files?: SkillFile[];
  /** The SKILL.md text, frontmatter included. */
  content?: string;
}

export interface ParsedSkill {
  name: string;
  description: string;
  invocation: SkillInvocation;
  /** The markdown after the frontmatter. */
  body: string;
  /** What stops it from being added, in words. Empty when it can be added. */
  problems: string[];
}

export const SOURCE_LABEL: Record<SkillSource, string> = { "built-in": "Built-in", team: "Team", personal: "Personal" };

const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Reads a SKILL.md: `---` frontmatter with `name`, `description` and an optional `invocation` (auto or manual), then the body. */
export function parseSkillMd(raw: string): ParsedSkill {
  const text = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text.trimStart());
  const fields = new Map<string, string>();
  if (m?.[1]) {
    const lines = m[1].split("\n");
    for (let i = 0; i < lines.length; i++) {
      const kv = /^([A-Za-z][\w-]*)\s*:\s*(.*)$/.exec(lines[i] ?? "");
      if (!kv?.[1]) continue;
      let value = (kv[2] ?? "").trim();
      // Indented lines under a key belong to it: a block scalar (`|`, `>`, with `-` or `+`) or a plain value that wraps.
      const more: string[] = [];
      while (i + 1 < lines.length && /^(\s+\S|\s*$)/.test(lines[i + 1] ?? "") && !/^[A-Za-z][\w-]*\s*:/.test(lines[i + 1] ?? "")) more.push((lines[++i] ?? "").trim());
      while (more.length && !more[more.length - 1]) more.pop();
      const block = /^([|>])[-+]?$/.exec(value);
      if (block) value = block[1] === "|" ? more.join("\n") : more.reduce((acc, l) => (!l ? `${acc}\n` : acc && !acc.endsWith("\n") ? `${acc} ${l}` : acc + l), "");
      else if (more.length) value = [value, ...more.filter(Boolean)].join(" ");
      fields.set(kv[1].toLowerCase(), value.trim().replace(/^(["'])([\s\S]*)\1$/, "$2"));
    }
  }
  const name = fields.get("name") ?? "";
  const description = fields.get("description") ?? "";
  const inv = (fields.get("invocation") ?? fields.get("invocationmode") ?? "").toLowerCase();
  const problems: string[] = [];
  if (!raw.trim()) problems.push("Paste the contents of a SKILL.md file.");
  else if (!m) problems.push("Start with a frontmatter block between two --- lines.");
  else {
    if (!name) problems.push("Add a name to the frontmatter.");
    else if (!NAME.test(name) || name.length > 64) problems.push("The name takes lowercase letters, digits and hyphens, up to 64 characters.");
    if (!description) problems.push("Add a description: the agent reads it to decide when to use the skill.");
    else if (description.length > 1024) problems.push("Keep the description under 1,024 characters.");
    if (inv && inv !== "auto" && inv !== "manual") problems.push("invocation is auto or manual.");
  }
  return { name, description, invocation: inv === "manual" ? "manual" : "auto", body: m?.[2]?.trim() ?? "", problems };
}

/** Whether a skill matches a search: name, description, category and author. */
export function skillMatches(s: Skill, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return `${s.name} ${s.description} ${s.category ?? ""} ${s.author ?? ""}`.toLowerCase().includes(q);
}
