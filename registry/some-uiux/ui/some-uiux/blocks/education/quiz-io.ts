/** @registry name="quiz-io" type="ui" title="Quiz JSON" description="parseQuiz and serializeQuiz: the JSON the quiz builder imports and exports. parseQuiz returns the quiz or the plain reasons it could not be read. No React." */
import type { Quiz, QuizKind, QuizQuestion } from "@/lib/some-uiux/quiz";

const KINDS: readonly QuizKind[] = ["single", "multi", "truefalse", "short"];

export type ParsedQuiz = { ok: true; quiz: Quiz } | { ok: false; errors: string[] };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

/** The quiz as pretty JSON, two spaces. */
export function serializeQuiz(quiz: Quiz): string {
  return JSON.stringify(quiz, null, 2);
}

/** Reads a quiz from JSON text. Every problem found is listed, so a pasted file can be fixed in one go. */
export function parseQuiz(text: string): ParsedQuiz {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, errors: ["This is not valid JSON."] };
  }
  if (!isObj(data)) return { ok: false, errors: ["Expected an object with a title and questions."] };
  const errors: string[] = [];
  if (!Array.isArray(data.questions)) return { ok: false, errors: ["Expected a questions list."] };
  const questions: QuizQuestion[] = [];
  data.questions.forEach((raw, i) => {
    const at = `Question ${i + 1}`;
    if (!isObj(raw)) return void errors.push(`${at} is not an object.`);
    const kind = raw.kind as QuizKind;
    if (!KINDS.includes(kind)) return void errors.push(`${at}: kind must be single, multi, truefalse or short.`);
    if (typeof raw.prompt !== "string") return void errors.push(`${at}: prompt must be text.`);
    if (!isStrings(raw.answer)) return void errors.push(`${at}: answer must be a list of text.`);
    const q: QuizQuestion = { id: typeof raw.id === "string" && raw.id ? raw.id : `q${i + 1}`, kind, prompt: raw.prompt, answer: raw.answer };
    if (kind === "single" || kind === "multi" || (kind === "truefalse" && raw.choices !== undefined)) {
      const ok = Array.isArray(raw.choices) && raw.choices.every((c) => isObj(c) && typeof c.id === "string" && typeof c.label === "string");
      if (!ok) return void errors.push(`${at}: choices must be a list of { id, label }.`);
      q.choices = (raw.choices as { id: string; label: string }[]).map((c) => ({ id: c.id, label: c.label }));
    }
    if (typeof raw.explanation === "string" && raw.explanation) q.explanation = raw.explanation;
    if (typeof raw.points === "number" && raw.points >= 0) q.points = raw.points;
    if (typeof raw.timeLimitSec === "number" && raw.timeLimitSec > 0) q.timeLimitSec = raw.timeLimitSec;
    questions.push(q);
  });
  if (errors.length) return { ok: false, errors };
  return { ok: true, quiz: { id: typeof data.id === "string" && data.id ? data.id : "quiz", title: typeof data.title === "string" ? data.title : "", questions } };
}
